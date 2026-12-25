// Compares the signatures in docs/scope.md with the exports in src, for each module and in both directions.
//   node test/contract/scope.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join, posix, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const provider = resolve(process.env.TSONIC_PROVIDER ?? root);
const installed = JSON.parse(readFileSync(join(provider, "tsonic.json"), "utf8"));
const mojo = installed.targets.includes("mojo");

function fieldOrder(members) {
    const fields = new Map();
    for (const line of members) {
        const field = line.match(/^(\w+): (?:static )?(?:readonly )?(\w+): /);
        if (field) {
            if (!fields.has(field[1])) fields.set(field[1], []);
            fields.get(field[1]).push(field[2]);
        }
    }
    return fields;
}

// The source and the inventory use a line per public declaration or member.
// Resolve named re-exports before comparing signatures, including every overload.
const plain = text => text.trim().replace(/\s+/g, " ").replace(/\( /g, "(").replace(/ \)/g, ")").replace(/^(?:public )?(?:async )?/, "");
const modules = new Map();
const key = (file, start, slot) => `${file}:${start}:${slot}`;

function publicRows(path) {
    return [...exportsOf(path).values()].flat();
}

function exportsOf(path, parents = []) {
    if (modules.has(path)) return modules.get(path);
    assert(!parents.includes(path), "Cyclic re-export in " + path);
    const text = readFileSync(join(provider, "src", path + ".ts"), "utf8");
    const found = new Map();
    function add(name, signatures) {
        if (!found.has(name)) found.set(name, []);
        found.get(name).push(...signatures);
    }
    function declaration(name, text, start = null, slot = null) {
        const file = path + ".ts";
        const id = start === null ? null : key(file, start, slot);
        add(name, [{ text, file, id, signature: text }]);
    }
    for (const { index } of text.matchAll(/^export\s/gm)) {
        const source = text.slice(index + 7).replace(/^declare (?=class )/, "");
        const reexport = source.match(/^(?:type )?\{([^}]+)\}\s+from "([.][^"]+)";/);
        if (reexport) {
            const origin = exportsOf(posix.join(posix.dirname(path), reexport[2]), [...parents, path]);
            for (const name of reexport[1].split(",").map(item => item.trim()).filter(Boolean)) {
                const [before, after = before] = name.replace(/^type /, "").split(/\s+as\s+/);
                assert(origin.has(before), path + " forwards an unknown name " + before);
                add(after, origin.get(before).map(row => ({
                    ...row, text: row.text.replace(/^(function |class |interface |type )?\w+/, (_, kind) => (kind ?? "") + after)
                })));
            }
            continue;
        }
        const alias = source.match(/^type (\w+) = [^;]+;/);
        if (alias) {
            declaration(alias[1], plain(alias[0].slice(0, -1)));
            continue;
        }
        const constant = source.match(/^const (\w+): [^;]+;/);
        if (constant) {
            declaration(constant[1], plain(constant[0].slice(0, -1)), index);
            continue;
        }
        const [, kind, name] = source.match(/^(?:async )?(function|class|interface) (\w+)/) ?? assert.fail(path + " unrecognized export " + source.split("\n")[0]);
        const open = source.indexOf("{");
        assert(open > 0, path + " missing declaration body for " + name);
        declaration(name, plain(source.slice(0, open)), kind === "function" ? index : null);
        if (kind === "function") continue;
        const end = source.indexOf("\n}", open);
        assert(end > open, path + " missing class end for " + name);
        const body = source.slice(open + 1, end);
        let slot = 0;
        const at = text.length - source.length + open + 1;
        for (const match of body.matchAll(/^ {4}(?:@drop\r?\n {4})?(?!\s|\}|\)|private |\/\/|@)([^{;]+)[{;]/gm)) {
            const header = name + ": " + plain(match[1]);
            if (kind === "interface") declaration(name, header, text.length - source.length + "interface ".length, slot++);
            else {
                const field = match[1].match(/^((?:(?:public|readonly) )*)\w+: /);
                declaration(name, header, at + match.index + 4 + (field?.[1].length ?? 0));
            }
        }
    }
    modules.set(path, found);
    return found;
}

function signatures(line) {
    const [, text] = line.match(/^export (.*?);?\s*(?:\/\/ (.*))?$/) ?? assert.fail("docs/scope.md: " + line);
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
if (mojo) {
    const enabled = ["path", "path/posix", "path/win32", "fs", "fs/promises", "os", "process", "url", "crypto"];
    for (const [name, entries] of listed) {
        if (!enabled.includes(name)) listed.delete(name);
        else if (name === "crypto") listed.set(name, entries.filter(line => /^function (hash|randomBytes|randomUUID)\(/.test(line)));
        else if (name === "fs" || name === "fs/promises") {
            listed.set(name, entries.filter(line => !/^(?:class FSWatcher|FSWatcher:|function (?:watch|createReadStream|createWriteStream)\()/.test(line)));
        } else if (name === "process") {
            // The text sink gains its stream interfaces together with node:stream.
            const selected = entries.filter(line => !/^(class ReadStream|ReadStream:|function (?:on\w+|stdin)\()/.test(line));
            listed.set(name, selected.filter(line => !line.startsWith("WriteStream:") ||
                line === "WriteStream: constructor(error: boolean)" || line === "WriteStream: write(text: string): void")
                .map(line => line === "class WriteStream implements WritableSink, StreamCompletion" ? "class WriteStream" : line));
        }
    }
}
const files = readdirSync(join(provider, "src"), { recursive: true }).filter(file => file.endsWith(".ts"));
const names = files.map(file => file.replaceAll("\\", "/"));
const { internal } = installed;
assert.deepEqual(names.map(file => file.slice(0, -3)).filter(file => !isBuiltin("node:" + file)).sort(), internal.toSorted(), "Files in src that are no module of Node, and internal in tsonic.json");
const exported = new Map(names.filter(file => !internal.includes(file.slice(0, -3))).map(file => [file.slice(0, -3), publicRows(file.slice(0, -3)).map(row => row.text)]));

assert.deepEqual([...listed.keys()].sort(), [...exported.keys()].sort(), "The modules of docs/scope.md and src");
const differences = [...exported].flatMap(([module, own]) => {
    const wanted = listed.get(module);
    assert.deepEqual(fieldOrder(own), fieldOrder(wanted), module + " public field order");
    assert.equal(new Set(own).size, own.length, module + " duplicate public signature");
    assert.equal(new Set(wanted).size, wanted.length, module + " duplicate documented signature");
    return [...own.filter(item => !wanted.includes(item)).map(item => `node:${module}: only in src: ${item}`), ...wanted.filter(item => !own.includes(item)).map(item => `node:${module}: only in docs/scope.md: ${item}`)];
});
for (const line of differences) console.error(line);
console.log(`${[...exported.values()].flat().length} exports and members, ${differences.length} differences`);
process.exitCode = differences.length === 0 ? 0 : 1;

// Multiple names for one declaration share its test and its outstanding entry.
export function checkUses(rows) {
    const declarations = new Map();
    for (const path of exported.keys()) {
        for (const row of publicRows(path)) if (row.id !== null) declarations.set(row.id, row);
    }
    const used = new Set(rows.filter(row => row.instance === installed.name).map(row => key(row.module, row.start, row.slot)));
    const outstanding = new Map();
    let covered = 0;
    for (const { id, file, signature } of declarations.values()) {
        if (used.has(id)) {
            covered++;
            continue;
        }
        if (!outstanding.has(file)) outstanding.set(file, []);
        outstanding.get(file).push(signature);
    }
    const missing = [...outstanding.keys()].sort().map(file => [file, outstanding.get(file).sort()]);
    console.log(`${covered} of ${declarations.size} public declarations used, ${declarations.size - covered} outstanding`);
    const listed = JSON.parse(readFileSync(join(root, "test/contract/uncovered.json"), "utf8"));
    assert.deepEqual(missing, listed, "Uncovered declarations differ from test/contract/uncovered.json");
}
