// Owns the contract case runner: builds and runs each case and compares outputs.
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

function copyDir(from, to, rewrite) {
    fs.mkdirSync(to, { recursive: true });
    for (const e of fs.readdirSync(from, { withFileTypes: true })) {
        const s = path.join(from, e.name);
        const d = path.join(to, e.name);
        if (e.isDirectory()) copyDir(s, d, rewrite);
        else if (rewrite && e.name.endsWith(".ts")) {
            const text = fs.readFileSync(s, "utf8").split('"node:').join('"../../../');
            fs.writeFileSync(d, text);
        } else fs.copyFileSync(s, d);
    }
}

function findCases(dir, out, module, parts) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) findCases(full, out, e.name, parts);
        else if (e.name.endsWith(".ts")) {
            const name = e.name.slice(0, -3);
            const label = `${module}/${name}`;
            if (!parts.length || parts.some((p) => label.includes(p))) out.push({ module, name, label });
        }
    }
    return out;
}

function run(cmd, args, cwd, timeout) {
    const opts = { cwd, timeout, maxBuffer: 67108864, encoding: "buffer" };
    return new Promise((resolve) => {
        execFile(cmd, args, opts, (error, stdout, stderr) => {
            resolve({ ok: !error, stdout, stderr, detail: error ? error.message : "" });
        });
    });
}

function firstDiff(expected, actual) {
    const a = expected.toString().split("\n");
    const b = actual.toString().split("\n");
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
        const want = JSON.stringify(a[i] ?? "<missing>");
        const got = JSON.stringify(b[i] ?? "<missing>");
        if (want !== got) return `line ${i + 1}: expected ${want}, got ${got}`;
    }
    return "bytes differ";
}

async function runCase(item, project, repo, driver) {
    const out = `out/${item.module}-${item.name}`;
    const app = `src/contract/cases/${item.module}/${item.name}.ts`;
    const build = await run("node", [driver, "--out", out, "--app", app], project, 60000);
    if (!build.ok) {
        const text = `${build.stdout}${build.stderr}`;
        return { ok: false, message: `compile failed\n${text || build.detail}` };
    }
    const exec = await run("node", [`${out}/start.mjs`], project, 10000);
    if (!exec.ok) {
        const text = `${exec.stdout}${exec.stderr}`;
        return { ok: false, message: `run failed\n${text || exec.detail}` };
    }
    const file = path.join(repo, "contract", "cases", item.module, `${item.name}.out`);
    const expected = fs.readFileSync(file);
    if (!expected.equals(exec.stdout)) {
        return { ok: false, message: `output differs\n${firstDiff(expected, exec.stdout)}` };
    }
    return { ok: true };
}

async function runAll(items, limit, fn) {
    const results = [];
    let index = 0;
    async function worker() {
        while (index < items.length) {
            const i = index;
            index += 1;
            results[i] = await fn(items[i]);
        }
    }
    const workers = [];
    for (let w = 0; w < Math.min(limit, items.length); w += 1) workers.push(worker());
    await Promise.all(workers);
    return results;
}

async function main() {
    const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
    const driver = process.env.TSONIC_JS ? path.resolve(process.env.TSONIC_JS) : "";
    const parts = process.argv.slice(2);
    const cases = findCases(path.join(repo, "contract", "cases"), [], "", parts);
    if (!driver) {
        console.error("TSONIC_JS is not set");
        console.log(`0 of ${cases.length} cases passed`);
        process.exitCode = 1;
        return;
    }
    if (!cases.length) {
        console.log("0 of 0 cases passed");
        process.exitCode = 1;
        return;
    }
    const base = path.join(repo, ".temp");
    fs.mkdirSync(base, { recursive: true });
    const project = fs.mkdtempSync(path.join(base, "run-"));
    let passed = 0;
    try {
        fs.writeFileSync(path.join(project, "tsonic.json"), JSON.stringify({ name: "cases", targets: ["js"] }));
        copyDir(path.join(repo, "src"), path.join(project, "src"), false);
        copyDir(path.join(repo, "contract"), path.join(project, "src", "contract"), true);
        // The library asks for the types of Node in the folder of the project.
        copyDir(path.join(repo, "node_modules", "@types", "node"), path.join(project, "node_modules", "@types", "node"), false);
        copyDir(path.join(repo, "node_modules", "undici-types"), path.join(project, "node_modules", "undici-types"), false);
        const results = await runAll(cases, 4, (item) => runCase(item, project, repo, driver));
        for (let i = 0; i < cases.length; i += 1) {
            if (results[i].ok) passed += 1;
            else console.log(`FAIL ${cases[i].label}\n${results[i].message}`);
        }
    } finally {
        fs.rmSync(project, { recursive: true, force: true });
    }
    console.log(`${passed} of ${cases.length} cases passed`);
    if (passed !== cases.length) process.exitCode = 1;
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
