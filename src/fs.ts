import {
    appendFileSync as nodeAppendFileSync,
    copyFileSync as nodeCopyFileSync,
    existsSync as nodeExistsSync,
    lstatSync as nodeLstatSync,
    mkdirSync as nodeMkdirSync,
    mkdtempSync as nodeMkdtempSync,
    readFileSync as nodeReadFileSync,
    readdirSync as nodeReaddirSync,
    realpathSync as nodeRealpathSync,
    renameSync as nodeRenameSync,
    rmSync as nodeRmSync,
    statSync as nodeStatSync,
    symlinkSync as nodeSymlinkSync,
    unlinkSync as nodeUnlinkSync,
    writeFileSync as nodeWriteFileSync,
    MakeDirectoryOptions as NodeMakeDirectoryOptions,
    RmOptions as NodeRmOptions,
    Stats as NodeStats
} from "fs";

export class MakeDirectoryOptions {
    recursive: boolean | null;

    constructor() { this.recursive = null; }
}

export class RmOptions {
    force: boolean | null;
    recursive: boolean | null;

    constructor() {
        this.force = null;
        this.recursive = null;
    }
}

export class Stats {
    readonly size: int64;
    readonly mtimeMs: float64;
    private readonly file: boolean;
    private readonly folder: boolean;
    private readonly link: boolean;

    constructor(size: int64, mtimeMs: float64, file: boolean, folder: boolean, link: boolean) {
        this.size = size;
        this.mtimeMs = mtimeMs;
        this.file = file;
        this.folder = folder;
        this.link = link;
    }

    isFile(): boolean { return this.file; }
    isDirectory(): boolean { return this.folder; }
    isSymbolicLink(): boolean { return this.link; }
}

// The same text is in fs/promises.ts.
function toStats(found: NodeStats): Stats {
    // Node has rounded a larger size already.
    const size = found.size();
    if (size > 9007199254740991) {
        throw new Error("ERR_OUT_OF_RANGE: The size of the file must be at most 9007199254740991");
    }
    return new Stats(
        int64(size),
        found.mtimeMs(),
        found.isFile(),
        found.isDirectory(),
        found.isSymbolicLink()
    );
}

export function appendFileSync(path: string, data: string): void { nodeAppendFileSync(path, data); }

export function copyFileSync(from: string, to: string): void { nodeCopyFileSync(from, to); }

export function existsSync(path: string): boolean { return nodeExistsSync(path); }

export function lstatSync(path: string): Stats { return toStats(nodeLstatSync(path)); }

export function mkdirSync(path: string): void { nodeMkdirSync(path); }

export function mkdirSync(path: string, options: MakeDirectoryOptions): void {
    let native = new NodeMakeDirectoryOptions();
    native.recursive = options.recursive;
    nodeMkdirSync(path, native);
}

export function mkdtempSync(prefix: string): string { return nodeMkdtempSync(prefix); }

export function readFileSync(path: string): uint8[] { return nodeReadFileSync(path); }

export function readFileSync(path: string, encoding: string): string {
    if (encoding !== "utf8") {
        throw new Error("ERR_INVALID_ARG_VALUE: The encoding must be utf8");
    }
    return nodeReadFileSync(path, "utf8");
}

export function readdirSync(path: string): string[] { return nodeReaddirSync(path); }

export function realpathSync(path: string): string { return nodeRealpathSync(path); }

export function renameSync(from: string, to: string): void { nodeRenameSync(from, to); }

export function rmSync(path: string): void { nodeRmSync(path); }

export function rmSync(path: string, options: RmOptions): void {
    let native = new NodeRmOptions();
    native.force = options.force;
    native.recursive = options.recursive;
    nodeRmSync(path, native);
}

export function statSync(path: string): Stats { return toStats(nodeStatSync(path)); }

export function symlinkSync(target: string, path: string): void { nodeSymlinkSync(target, path); }

export function unlinkSync(path: string): void { nodeUnlinkSync(path); }

export function writeFileSync(path: string, data: string): void { nodeWriteFileSync(path, data); }

export function writeFileSync(path: string, data: Slice<uint8>): void { nodeWriteFileSync(path, data); }
