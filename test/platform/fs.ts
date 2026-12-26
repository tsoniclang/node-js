import { StatOptions, cpSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { stdout } from "node:process";

export function main(): void {
    writeFileSync("entry", "body");
    let options = new StatOptions();
    options.throwIfNoEntry = false;
    symlinkSync("absent", "link");
    if (statSync("entry/child", options) !== null) throw new Error("statSync wrong parent");
    try {
        cpSync("link", "copy");
        throw new Error("copied missing target");
    } catch (error) {
        if (!error.message.startsWith("ENOENT")) throw move(error);
    }
    stdout().write("native file rules\n");
}
