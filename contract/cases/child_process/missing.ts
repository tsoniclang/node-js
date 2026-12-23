import { spawnSync } from "node:child_process";
import { stdout } from "node:process";

export function main(): void {
    const args: string[] = [];
    let missing: boolean = false;
    // Node reports a command that does not start in the result; this library throws instead.
    try {
        const result = spawnSync("tsonic-command-that-does-not-exist", args);
        missing = result.status === null;
    } catch (error) {
        missing = error.message.startsWith("ENOENT");
    }
    stdout().write(`${missing}\n`);
}
