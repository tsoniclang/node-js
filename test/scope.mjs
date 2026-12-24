// Compares the signatures in docs/scope.md with the exports in src, for each module and in both directions.
//   node test/scope.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const plain = text => text.replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").trim();

// One entry for each function, for each class and for each member of a class that is not private.
function exportsOf(text, path) {
    const found = [];
    for (const { index, 0: line } of text.matchAll(/^export\b.*/gm)) {
        const [, kind, name] = line.match(/^export (?:async )?(function|class) (\w+)/) ?? assert.fail(`${path}: ${line} is neither a function nor a class`);
        const rest = text.slice(index + "export ".length), open = rest.indexOf("{");
        if (kind === "function") {
            found.push(plain(rest.slice(0, open)).replace(/^async /, ""));
        } else {
            found.push("class " + name);
            const body = rest.slice(open + 2, rest.indexOf("\n}"));
            for (const [, member] of body.matchAll(/^ {4}(?! |\}|private )([^{;]+)[{;]/gm)) found.push(`${name}: ${plain(member)}`);
        }
    }
    return found;
}

// `join(a: string, …): string;   // 1 to 8 inputs` stands for eight signatures.
function signatures(line) {
    const [, text, comment = ""] = line.match(/^export (.*?);?\s*(?:\/\/ (.*))?$/) ?? assert.fail("docs/scope.md: " + line);
    const several = text.match(/^(function \w+)\(a: (\w+), …\)(.*)$/);
    if (several !== null) {
        const [, first, last] = comment.match(/^(\d) to (\d) inputs$/) ?? assert.fail("docs/scope.md has no number of inputs: " + line);
        return Array.from({ length: last - first + 1 }, (_, more) => `${several[1]}(${[..."abcdefghi"].slice(0, Number(first) + more).map(name => `${name}: ${several[2]}`).join(", ")})${several[3]}`);
    }
    const type = text.match(/^class (\w+) \{ (.*) \}$/);
    return type === null ? [text] : ["class " + type[1], ...type[2].split(";").map(member => `${type[1]}: ${plain(member)}`)];
}

const page = readFileSync(join(root, "docs/scope.md"), "utf8");
const listed = new Map(page.split(/^## /m).filter(part => part.startsWith("node:")).map(part => {
    const [title, ...lines] = part.split("\n");
    return [title.slice("node:".length), lines.filter(line => line.startsWith("    ")).flatMap(line => signatures(line.trim()))];
}));
const files = readdirSync(join(root, "src"), { recursive: true }).filter(file => file.endsWith(".ts"));
const names = files.map(file => file.replaceAll("\\", "/"));
assert.deepEqual(names.filter(file => !isBuiltin("node:" + file.slice(0, -3))), [], "Files in src that are no module of Node");
const exported = new Map(names.map(file => [file.slice(0, -3), exportsOf(readFileSync(join(root, "src", file), "utf8"), file)]));

assert.deepEqual([...listed.keys()].sort(), [...exported.keys()].sort(), "The modules of docs/scope.md and src");
// The conversion of what stat gives stands twice.
const conversion = file => readFileSync(join(root, "src", file), "utf8").match(/^function toStats[^]*?^}/m)?.[0] ?? assert.fail(file + " has no toStats");
assert.equal(conversion("fs/promises.ts"), conversion("fs.ts"), "toStats in src/fs/promises.ts and in src/fs.ts");

const differences = [...exported].flatMap(([module, own]) => {
    const wanted = listed.get(module);
    return [...own.filter(item => !wanted.includes(item)).map(item => `node:${module}: only in src: ${item}`), ...wanted.filter(item => !own.includes(item)).map(item => `node:${module}: only in docs/scope.md: ${item}`)];
});
for (const line of differences) console.error(line);
console.log(`${[...exported.values()].flat().length} exports and members, ${differences.length} differences`);
process.exitCode = differences.length === 0 ? 0 : 1;
