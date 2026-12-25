import { coded } from "./events/transport.mjs";
import { statRecord, entryRecord } from "./fs/from-node.mjs";
import {
    chmodSync,
    cpSync,
    globSync,
    lstatSync,
    lutimesSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    statfsSync,
    statSync,
    utimesSync
} from "fs";

export function readTextNative(path, encoding) {
    try { return readFileSync(path, encoding); }
    catch (error) { throw coded(error); }
}

export function statNative(path, follow, throwIfNoEntry) {
    const options = { throwIfNoEntry: throwIfNoEntry };
    const found = follow ? statSync(path, options) : lstatSync(path, options);
    if (found === undefined) {
        return null;
    }
    return statRecord(found);
}

export function readdirNamesNative(path, recursive) {
    return readdirSync(path, { recursive: recursive });
}

export function readdirEntriesNative(path, recursive) {
    const entries = readdirSync(path, { withFileTypes: true, recursive: recursive });
    return entries.map(entryRecord);
}

export function statfsNative(path) {
    const found = statfsSync(path, { bigint: true });
    return {
        type: found.type,
        bsize: found.bsize,
        blocks: found.blocks,
        bfree: found.bfree,
        bavail: found.bavail,
        files: found.files,
        ffree: found.ffree
    };
}

export function globOptionsNative(pattern, cwd, exclude) {
    return globSync(pattern, { cwd: cwd ?? undefined, exclude: exclude ?? undefined });
}

export function chmodNative(path, mode) {
    chmodSync(path, mode);
}

export function utimesNative(path, follow, atimeSeconds, mtimeSeconds) {
    if (follow) {
        utimesSync(path, atimeSeconds, mtimeSeconds);
    } else {
        lutimesSync(path, atimeSeconds, mtimeSeconds);
    }
}

export function cpNative(
    from,
    to,
    recursive,
    dereference,
    force,
    errorOnExist,
    preserveTimestamps,
    verbatimSymlinks
) {
    try {
        cpSync(from, to, { recursive, dereference, force, errorOnExist, preserveTimestamps, verbatimSymlinks });
    } catch (error) {
        throw coded(error);
    }
}

export function mkdirNative(path, recursive) {
    const created = recursive ? mkdirSync(path, { recursive: true }) : (mkdirSync(path), undefined);
    return created === undefined ? null : created;
}
