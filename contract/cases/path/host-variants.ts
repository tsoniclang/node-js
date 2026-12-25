import { parse, format, matchesGlob, delimiter } from "node:path";
import { parse as windows, format as windowsFormat, sep as windowsSep } from "node:path/win32";
import { parse as unix, format as unixFormat, sep as unixSep } from "node:path/posix";
import { stdout } from "node:process";

export function main(): void {
    const parts = parse("/tmp/report.txt");
    if (parts.base !== "report.txt" || parts.ext !== ".txt" || parts.name !== "report") throw new Error("parts");
    if (format(parts) !== "/tmp/report.txt" || delimiter().isEmpty) throw new Error("format");
    if (!matchesGlob("report.txt", "*.txt") || matchesGlob("a.ts", "*.js")) throw new Error("glob");
    if (windowsSep() !== "\\" || unixSep() !== "/") throw new Error("separators");
    if (windowsFormat(windows("C:\\dir\\a.txt")) !== "C:\\dir\\a.txt") throw new Error("win32");
    if (unixFormat(unix("/a/b/")) !== "/a/b") throw new Error("posix");
    stdout().write("path variants ok\n");
}
