// Compares the signatures in docs/scope.md with the exports in src, for each module and in both directions.
//   node test/scope.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// The source and the inventory use a line per public declaration or member.
// Resolve named re-exports before comparing signatures, including every overload.
const plain = text => text.trim().replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").replace(/^(?:public )?(?:async )?/, "");
const modules = new Map();
function exportsOf(path, parents = []) {
    if (modules.has(path)) return modules.get(path);
    assert(!parents.includes(path), "Cyclic re-export in " + path);
    const text = readFileSync(join(root, "src", path + ".ts"), "utf8");
    const found = new Map();
    function add(name, signatures) {
        if (!found.has(name)) found.set(name, []);
        found.get(name).push(...signatures);
    }
    for (const { index } of text.matchAll(/^export\s/gm)) {
        const source = text.slice(index + 7).replace(/^declare (?=class )/, "");
        const reexport = source.match(/^(?:type )?\{([^}]+)\}\s+from "([.][^"]+)";/);
        if (reexport) {
            const origin = exportsOf(posix.join(posix.dirname(path), reexport[2]), [...parents, path]);
            for (const name of reexport[1].split(",").map(item => item.trim()).filter(Boolean)) {
                const [before, after = before] = name.replace(/^type /, "").split(/\s+as\s+/);
                assert(origin.has(before), path + " forwards an unknown name " + before);
                add(after, origin.get(before).map(line => line.replace(/^(function |class |interface |type )?\w+/, (_, kind) => (kind ?? "") + after)));
            }
            continue;
        }
        const alias = source.match(/^type (\w+) = [^;]+;/);
        if (alias) {
            add(alias[1], [plain(alias[0].slice(0, -1))]);
            continue;
        }
        const [, kind, name] = source.match(/^(?:async )?(function|class|interface) (\w+)/) ?? assert.fail(path + " unrecognized export " + source.split("\n")[0]);
        const open = source.indexOf("{");
        assert(open > 0, path + " missing declaration body for " + name);
        add(name, [plain(source.slice(0, open))]);
        if (kind === "function") continue;
        const end = source.indexOf("\n}", open);
        assert(end > open, path + " missing class end for " + name);
        const body = source.slice(open + 1, end);
        for (const [, header] of body.matchAll(/^ {4}(?!\s|\}|\)|private |\/\/|@)([^{;]+)[{;]/gm)) add(name, [name + ": " + plain(header)]);
    }
    modules.set(path, found);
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
    const type = text.match(/^(class|interface) (\w+)((?:<[^{}]+>)?(?: implements [\w, ]+)?) \{ (.*) \}$/);
    return type === null ? [text] : [type[1] + " " + type[2] + type[3], ...type[4].split(";").map(member => `${type[2]}: ${plain(member)}`)];
}

const more = readdirSync(join(root, "docs/scope")).filter(name => name.endsWith(".md")).sort();
const pages = ["scope.md", ...more.map(name => "scope/" + name)];
const listed = new Map();
for (const path of pages) {
    const page = readFileSync(join(root, "docs", path), "utf8");
    for (const part of page.split(/^## /m).filter(part => part.startsWith("node:"))) {
        const [title, ...lines] = part.split("\n");
        const name = title.slice("node:".length);
        assert(!listed.has(name), "Duplicate module in inventory " + title);
        listed.set(name, lines.filter(line => line.startsWith("    ")).flatMap(line => signatures(line.trim())));
    }
}
// The promise module has the same public declarations, checked independently.
for (const [name, entries] of listed) {
    if (entries.length !== 1) continue;
    const forwarded = entries[0].match(/^\* from "node:([^"]+)"$/);
    if (!forwarded) continue;
    assert(listed.has(forwarded[1]) && name !== forwarded[1], "Unknown forwarding source " + entries[0]);
    listed.set(name, listed.get(forwarded[1]));
}
const files = readdirSync(join(root, "src"), { recursive: true }).filter(file => file.endsWith(".ts"));
const names = files.map(file => file.replaceAll("\\", "/"));
const { internal } = JSON.parse(readFileSync(join(root, "tsonic.json"), "utf8"));
assert.deepEqual(names.map(file => file.slice(0, -3)).filter(file => !isBuiltin("node:" + file)).sort(), internal.toSorted(), "Files in src that are no module of Node, and internal in tsonic.json");
const exported = new Map(names.filter(file => !internal.includes(file.slice(0, -3))).map(file => [file.slice(0, -3), [...exportsOf(file.slice(0, -3)).values()].flat()]));

assert.deepEqual([...listed.keys()].sort(), [...exported.keys()].sort(), "The modules of docs/scope.md and src");
const differences = [...exported].flatMap(([module, own]) => {
    const wanted = listed.get(module);
    assert.equal(new Set(own).size, own.length, module + " duplicate public signature");
    assert.equal(new Set(wanted).size, wanted.length, module + " duplicate documented signature");
    return [...own.filter(item => !wanted.includes(item)).map(item => `node:${module}: only in src: ${item}`), ...wanted.filter(item => !own.includes(item)).map(item => `node:${module}: only in docs/scope.md: ${item}`)];
});
for (const line of differences) console.error(line);
console.log(`${[...exported.values()].flat().length} exports and members, ${differences.length} differences`);
process.exitCode = differences.length === 0 ? 0 : 1;
