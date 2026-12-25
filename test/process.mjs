// Check the Node interface and status through an installed client.
const imports = 'import { exitCode, setExitCode, stdout } from "node:process";';
const line = "0123456789abcdef".repeat(32) + "\n";
const count = 512;

function status(body, options = {}) {
    const extra = options.wait ? 'import { readFile } from "node:fs/promises";' : "";
    const main = options.wait ? "async function main(): Task<void>" : "function main(): void";
    return { code: 3, expected: "", ...options, source: `${imports}
${extra}
export ${main} {
    if (exitCode() !== null) throw new Error("initial status");
    setExitCode(3);
    if ((exitCode() ?? 0) !== 3) throw new Error("read status");
    ${body}
}
` };
}

export const processCases = new Map([
    ["process/status-end.ts", status("")],
    ["process/status-wait.ts", status(`const data = await readFile("src/main.ts");
    if (data.count === 0 || (exitCode() ?? 0) !== 3) throw new Error("after wait");`, { wait: true })],
    ["process/status-throw.ts", status('throw new Error("uncaught after 3");',
        { code: 1, error: "uncaught after 3" })],
    ["process/status-clear.ts", status(`setExitCode(null);
    if (exitCode() !== null) throw new Error("clear status");`, { code: 0 })],
    ["process/status-pipe.ts", status(`const out = stdout();
    for (let n: int32 = 0; n < ${count}; n++) out.write(${JSON.stringify(line)});`,
        { expected: line.repeat(count) })],
    ["process/interface.ts", {
        source: `import { version, versions, release, stdout } from "node:process";
export function main(): void {
    stdout().write(version() + "\\n" + (versions().get("node") ?? "") + "\\n" + release() + "\\n");
}
`,
        expected: [process.version, process.versions.node, process.release.name, ""].join("\n")
    }]
]);
