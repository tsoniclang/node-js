import {
    argv as nodeArgv,
    chdir as nodeChdir,
    cwd as nodeCwd,
    exit as nodeExit,
    pid as nodePid,
    platform as nodePlatform
} from "process";

declare function readEnvironment(name: string): string | null;
declare function readExitCode(): int32 | null;
declare function writeExitCode(code: int32): void;
declare function writeOut(text: string): void;
declare function writeError(text: string): void;

export class WriteStream {
    private readonly error: boolean;

    constructor(error: boolean) {
        this.error = error;
    }

    write(text: string): void {
        if (this.error) {
            writeError(text);
        } else {
            writeOut(text);
        }
    }
}

export function argv(): string[] { return nodeArgv(); }

export function chdir(path: string): void { nodeChdir(path); }

export function cwd(): string { return nodeCwd(); }

export function env(name: string): string | null { return readEnvironment(name); }

export function exit(code: int32): never { nodeExit(float64(code)); }

export function exitCode(): int32 | null { return readExitCode(); }

export function exitCode(code: int32): void { writeExitCode(code); }

export function pid(): int32 { return int32(nodePid()); }

export function platform(): string { return nodePlatform(); }

export function stderr(): WriteStream { return new WriteStream(true); }

export function stdout(): WriteStream { return new WriteStream(false); }
