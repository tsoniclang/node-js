import { MakeDirectoryOptions as NodeMakeDirectoryOptions, RmOptions as NodeRmOptions, Stats as NodeStats } from "fs";
import {
    copyFile as nodeCopyFile,
    mkdir as nodeMkdir,
    mkdtemp as nodeMkdtemp,
    readFile as nodeReadFile,
    readdir as nodeReaddir,
    rename as nodeRename,
    rm as nodeRm,
    stat as nodeStat,
    unlink as nodeUnlink,
    writeFile as nodeWriteFile
} from "fs/promises";
import { MakeDirectoryOptions, RmOptions, Stats } from "../fs";

// The same text is in fs.ts.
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

export async function copyFile(from: string, to: string): Task<void> {
    await nodeCopyFile(from, to);
}

export async function mkdir(path: string): Task<void> {
    await nodeMkdir(path);
}

export async function mkdir(path: string, options: MakeDirectoryOptions): Task<void> {
    let native = new NodeMakeDirectoryOptions();
    native.recursive = options.recursive;
    await nodeMkdir(path, native);
}

export async function mkdtemp(prefix: string): Task<string> {
    const path = await nodeMkdtemp(prefix);
    return path;
}

export async function readFile(path: string): Task<uint8[]> {
    const data = await nodeReadFile(path);
    return move(data);
}

export async function readFile(path: string, encoding: string): Task<string> {
    if (encoding !== "utf8") {
        throw new Error("ERR_INVALID_ARG_VALUE: The encoding must be utf8");
    }
    const text = await nodeReadFile(path, "utf8");
    return text;
}

export async function readdir(path: string): Task<string[]> {
    const names = await nodeReaddir(path);
    return move(names);
}

export async function rename(from: string, to: string): Task<void> {
    await nodeRename(from, to);
}

export async function rm(path: string): Task<void> {
    await nodeRm(path);
}

export async function rm(path: string, options: RmOptions): Task<void> {
    let native = new NodeRmOptions();
    native.force = options.force;
    native.recursive = options.recursive;
    await nodeRm(path, native);
}

export async function stat(path: string): Task<Stats> {
    const found = await nodeStat(path);
    return toStats(found);
}

export async function unlink(path: string): Task<void> {
    await nodeUnlink(path);
}

export async function writeFile(path: string, data: string): Task<void> {
    await nodeWriteFile(path, data);
}

export async function writeFile(path: string, data: owned<uint8[]>): Task<void> {
    await nodeWriteFile(path, move(data));
}
