import { hash } from "node:crypto";
import { stdout } from "node:process";

export function main(): void {
    stdout().write(`${hash("md5", "abc")}\n`);
}
