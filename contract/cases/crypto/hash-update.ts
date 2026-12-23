import { createHash, hash } from "node:crypto";
import { stdout } from "node:process";

export function main(): void {
    let h = createHash("sha256");
    h.update("a");
    h.update("bc");
    const once = hash("sha256", "abc");
    const twice = h.digest("hex");
    stdout().write(`${once === twice}\n`);
}
