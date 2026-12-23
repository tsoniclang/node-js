import { hash } from "node:crypto";
import { stdout } from "node:process";

export function main(): void {
    let bytes: uint8[] = [97, 98, 99];
    const value = hash("sha256", bytes);
    stdout().write(`${value}\n`);
}
