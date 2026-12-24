import {
    argv as nodeArgv,
    cwd as nodeCwd,
    exit as nodeExit,
    pid as nodePid,
    platform as nodePlatform
} from "process";
import { isMainThread as nodeIsMainThread } from "worker_threads";

declare function readEnvironment(name: string): string | null;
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

export function cwd(): string { return nodeCwd(); }

export function env(name: string): string | null { return readEnvironment(name); }

// Node ends only the worker if a worker calls it.
export function exit(code: int32): never {
    if (!nodeIsMainThread()) {
        throw new Error("ERR_WORKER_UNSUPPORTED_OPERATION: Only the first thread of the program can end it");
    }
    nodeExit(float64(code));
}

export function pid(): int32 { return int32(nodePid()); }

export function platform(): string { return nodePlatform(); }

export function stderr(): WriteStream { return new WriteStream(true); }

export function stdout(): WriteStream { return new WriteStream(false); }
