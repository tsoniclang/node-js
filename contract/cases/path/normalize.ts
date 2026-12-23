import { isAbsolute, normalize } from "node:path";
import { stdout } from "node:process";

export function main(): void {
    stdout().write(`${normalize("a/../b")}\n`);
    stdout().write(`${normalize("a/./b")}\n`);
    stdout().write(`${normalize("a//b")}\n`);
    stdout().write(`${normalize("a/b/..")}\n`);
    stdout().write(`${normalize("a/../../b")}\n`);
    stdout().write(`${normalize("")}\n`);
    stdout().write(`${isAbsolute("/foo")}\n`);
    stdout().write(`${isAbsolute("foo/bar")}\n`);
    stdout().write(`${isAbsolute("./foo")}\n`);
    stdout().write(`${isAbsolute("/")}\n`);
}
