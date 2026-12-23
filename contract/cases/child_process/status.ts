import { spawnSync } from "node:child_process";
import { stdout } from "node:process";

export function main(): void {
    const args: string[] = ["-c", "printf err >&2; exit 3"];
    const result = spawnSync("sh", args);
    stdout().write(`${result.status}\n`);
    stdout().write(`${result.stderr}\n`);
}
