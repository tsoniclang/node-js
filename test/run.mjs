// Builds each case of contract/ as a package that has this library installed, runs it, and compares the output.
//   node test/run.mjs [PART…]
// TSONIC_JS is the start file of another tsonic-js. Without it the installed command is used.
import { withDns } from "./dns.mjs";
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, copyFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), cases = join(root, "contract/cases"), parts = process.argv.slice(2);
const { name: library } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const command = process.env.TSONIC_JS === undefined ? ["tsonic-js"] : [process.execPath, resolve(process.env.TSONIC_JS)];
const names = readdirSync(cases, { recursive: true }).filter(name => name.endsWith(".ts") && (parts.length === 0 || parts.some(part => name.includes(part)))).sort();

function run([program, ...inputs], cwd) {
    return new Promise(done => execFile(program, inputs, { cwd, timeout: 60000 }, (error, output, errors) => done({ ok: error === null, output, errors: errors + (error?.code ?? "") })));
}

// The first line that is different.
function difference(wanted, given) {
    const a = wanted.split("\n"), b = given.split("\n"), at = a.findIndex((line, index) => line !== b[index]);
    return at < 0 ? `more output: ${JSON.stringify(b[a.length])}` : `line ${at + 1}: wanted ${JSON.stringify(a[at])}, is ${JSON.stringify(b[at])}`;
}

async function check(name, folder, endpoint) {
    if (name === "dns/records.ts" && endpoint === undefined) {
        return withDns(address => check(name, folder, address));
    }
    mkdirSync(join(folder, "src"), { recursive: true });
    mkdirSync(join(folder, "node_modules/@tsonic"), { recursive: true });
    symlinkSync(root, join(folder, "node_modules", library), "dir");
    if (endpoint) {
        const program = readFileSync(join(cases, name), "utf8").replace("127.0.0.1:0", endpoint);
        writeFileSync(join(folder, "src/main.ts"), program);
    } else copyFileSync(join(cases, name), join(folder, "src/main.ts"));
    if (name.startsWith("child/")) copyFileSync(join(root, "test/echo.mjs"), join(folder, "echo.mjs"));
    writeFileSync(join(folder, "package.json"), JSON.stringify({ private: true, type: "module", dependencies: { [library]: "*" } }));
    writeFileSync(join(folder, "tsonic.json"), JSON.stringify({ main: "src/main.ts", targets: ["js"] }));
    const built = await run([...command, "build"], folder);
    if (!built.ok) return built.output + built.errors;
    if (name.startsWith("net/tls-") || name.startsWith("net/https-") || name.startsWith("net/http2-secure")) {
        // Ephemeral identity confined to this case's temporary directory.
        const identity = await run(["openssl", "req", "-x509", "-newkey", "ec",
            "-pkeyopt", "ec_paramgen_curve:prime256v1", "-nodes", "-days", "1",
            "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost",
            "-keyout", "loopback.key", "-out", "loopback.crt"], folder);
        if (!identity.ok) return "Cannot create local TLS test identity. " + identity.errors;
    }
    const { ok, output, errors } = await run([process.execPath, "out/js/start.mjs"], folder), wanted = readFileSync(join(cases, name.replace(/ts$/, "out")), "utf8");
    if (!ok) return output + errors;
    if (name === "process/handles.ts" && errors !== "independent diagnostic\n") {
        return "Expected diagnostic after ending a stderr wrapper, received " + JSON.stringify(errors);
    }
    const warning = join(cases, name.replace(/ts$/, "warnings"));
    if (existsSync(warning)) {
        const actual = [...errors.matchAll(/\b(\w+Warning):/g)].map(match => match[1]).join("\n") + "\n";
        const expected = readFileSync(warning, "utf8");
        if (expected !== actual) return "warnings " + difference(expected, actual);
    }
    return output === wanted ? null : difference(wanted, output);
}

mkdirSync(join(root, ".temp"), { recursive: true });
const work = mkdtempSync(join(root, ".temp/run-")), failed = [];
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < names.length) {
        const name = names[next++], reason = await check(name, join(work, name.replace(/[/.]/g, "-")));
        if (reason !== null) failed.push(`FAIL ${name}\n${reason}`);
    }
}));
rmSync(work, { recursive: true });
for (const text of failed) console.log(text);
console.log(`${names.length - failed.length} of ${names.length} cases passed`);
process.exitCode = failed.length === 0 && names.length > 0 ? 0 : 1;
