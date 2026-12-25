import { checkRetention } from "./retention.mjs";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const text = file => readFileSync(join(root, file), "utf8");
const files = folder => readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile()).map(entry => posix.join(folder, entry.parentPath.slice(join(root, folder).length), entry.name));
const sorted = items => [...items].sort();
const same = (actual, wanted, message) => assert.deepEqual(sorted(actual), sorted(wanted), message);
const paths = cell => [...cell.matchAll(/`([^`]+)`/g)].map(match => match[1]);
const links = cell => cell === "—" ? [] : cell.split(", ");
const modules = new Map();
const layers = new Set();
const design = text("docs/design.md");
const inventory = design.split("## 2. Module map\n")[1].split("### Structure check")[0];
for (const line of inventory.split("\n").filter(row => row.startsWith("| ")).slice(2)) {
    const row = line.slice(2, -2).split(" | ");
    assert.equal(row.length, 8, line);
    const [layer, name, purpose, allowed, folders, entries, part, tests] = row;
    assert(layer && name && purpose && !modules.has(name), line);
    layers.add(layer);
    modules.set(name, {
        layer, allowed: links(allowed), folders: paths(folders), entries: paths(entries),
        part: paths(part)[0], tests: paths(tests)[0], files: [],
    });
}
const visited = new Set();
function validate(name, stack = []) {
    assert(!stack.includes(name), "Module cycle " + [...stack, name].join(" → "));
    if (visited.has(name)) return;
    const current = modules.get(name);
    assert(current, "Unknown module " + name);
    for (const imported of current.allowed) {
        validate(imported, [...stack, name]);
        assert([...layers].indexOf(modules.get(imported).layer) <= [...layers].indexOf(current.layer),
            name + " imports a higher layer " + imported);
    }
    visited.add(name);
}
for (const name of modules.keys()) validate(name);

const owners = new Map();
const content = new Map();
const groups = new Map();
const named = [...files("src"), ...files("contract/cases"), ...files("test")];
const documents = files("docs").filter(file => file.endsWith(".md"));
for (const file of [...named, ...documents]) {
    const folder = posix.dirname(file);
    for (const part of folder.split("/")) {
        assert(!["internal", "misc", "common", "helpers"].includes(part), "Folder without a subject " + folder);
        if (part === "support") assert.equal(folder, "test/support");
    }
    assert.notEqual(folder, "test", "Ungrouped test " + file);
    const source = text(file);
    content.set(file, source);
    const lines = source.split("\n").length - Number(source.endsWith("\n"));
    assert(lines <= 600, file + " has " + lines + " lines, limit 600");
    if (!groups.has(folder)) groups.set(folder, new Set());
    groups.get(folder).add(posix.basename(file).replace(/\.(rules\.json|ts|mjs|json|md|out|err|warnings)$/, ""));
    if (!file.endsWith(".md")) continue;
    for (const match of source.matchAll(/^### Files of ([a-z0-9_-]+)\n\n((?:- .+\n)+)/gm)) {
        const name = match[1];
        const mod = modules.get(name);
        assert(mod, "Unmapped module " + name);
        assert.equal(file, mod.part, name + " is listed outside its part");
        assert(!mod.files.length, "Repeated file list for " + name);
        for (const path of paths(match[2])) {
            assert(!owners.has(path), "Repeated file " + path);
            owners.set(path, name);
            mod.files.push(path);
        }
    }
}
for (const [folder, units] of groups) {
    // Public node: imports fix the 28 top-level module names.
    const limit = folder === "src" ? 28 : 20;
    assert(units.size <= limit, folder + " has " + units.size + " units, limit " + limit);
    const prefixes = new Map();
    for (const unit of units) {
        const [word] = unit.split(/[-_]/);
        prefixes.set(word, (prefixes.get(word) ?? 0) + 1);
    }
    for (const [word, count] of prefixes) assert(count < 3, folder + " has " + count + " units starting with " + word);
}
same(owners.keys(), named, "Files in the package and the module parts");
const entryPoints = [];
for (const [name, mod] of modules) {
    const cases = mod.files.filter(file => file.startsWith("contract/cases/") || file.startsWith("test/"));
    assert(cases.length && cases.every(file => file.startsWith(mod.tests + "/")), name + " test folder");
    if (mod.layer !== "tests") assert.equal(mod.tests, "contract/cases/" + name);
    const folders = new Set(mod.files.filter(file => !file.startsWith("contract/cases/")).map(dirname));
    same(folders, mod.folders, name + " folders");
    for (const path of mod.entries) {
        assert.equal(owners.get(path), name, "Public entry " + path);
        entryPoints.push(path);
    }
}
const { internal } = JSON.parse(text("tsonic.json"));
same(named.filter(file => file.startsWith("src/") && file.endsWith(".ts")),
    [...entryPoints, ...internal.map(module => "src/" + module + ".ts")], "Private modules and public entries");

for (const [file, name] of owners) {
    if (!file.endsWith(".ts") && !file.endsWith(".mjs")) continue;
    for (const match of content.get(file).matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.[^"']+)["']/g)) {
        const path = posix.join(posix.dirname(file), match[1]);
        const target = owners.get(path.endsWith(".mjs") ? path : path + ".ts");
        assert(target, file + " imports unknown path " + path);
        assert(target === name || modules.get(name).allowed.includes(target), file + " imports " + target);
    }
}
checkRetention(join(root, "src"), new Map());
console.log(modules.size + " modules, " + owners.size + " files checked");
