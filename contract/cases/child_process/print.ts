import { spawnSync } from "node:child_process";
import { stdout } from "node:process";

export function main(): void {
    const args: string[] = ["-c", "printf hello"];
    const result = spawnSync("sh", args);
    stdout().write(`${result.stdout}\n`);
}
