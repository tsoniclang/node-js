import { hash } from "node:crypto";
import { stdout } from "node:process";

export function main(): void {
    stdout().write(`${hash("sha256", "abc")}\n`);
}
