import { NativeStream, readableFromNative, writableFromNative } from "../stream/platform";
import type { Readable, Writable } from "../stream";
import { StreamOptions, WriteStreamOptions, validatePosition } from "./options";

type StreamConfig = {
    flags: string, start: int64 | null, end: int64 | null, mode: uint32 | null,
    highWaterMark: uint32 | null, autoClose: boolean | null
};

declare function openReadStream(path: string, options: StreamConfig): NativeStream;
declare function openWriteStream(path: string, options: StreamConfig): NativeStream;

function checkEncoding(encoding: string | null): void {
    if (encoding !== null && encoding !== "utf8") throw new Error("ERR_INVALID_ARG_VALUE: Expected utf8");
}

export function createReadStream(path: string): Readable {
    return createReadStream(path, new StreamOptions());
}

export function createReadStream(path: string, options: StreamOptions): Readable {
    const flags = options.flags ?? "r";
    if (flags !== "r") throw new Error("ERR_INVALID_ARG_VALUE: Expected r");
    checkEncoding(options.encoding);
    validatePosition(options.start);
    validatePosition(options.end);
    const start = options.start;
    const end = options.end;
    if (start !== null && end !== null && end < start) throw new Error("ERR_OUT_OF_RANGE: end precedes start");
    return readableFromNative(openReadStream(path, {
        flags: flags, start: start, end: end, mode: null,
        highWaterMark: options.highWaterMark, autoClose: options.autoClose
    }));
}

export function createWriteStream(path: string): Writable {
    return createWriteStream(path, new WriteStreamOptions());
}

export function createWriteStream(path: string, options: WriteStreamOptions): Writable {
    const flags = options.flags ?? "w";
    if (flags !== "w" && flags !== "a" && flags !== "r+" && flags !== "wx" && flags !== "ax") {
        throw new Error("ERR_INVALID_ARG_VALUE: Invalid write flag");
    }
    checkEncoding(options.encoding);
    validatePosition(options.start);
    const mode = options.mode;
    if (mode !== null && mode > 4095) throw new Error("ERR_OUT_OF_RANGE: Invalid mode");
    return writableFromNative(openWriteStream(path, {
        flags: flags, start: options.start, end: null, mode: mode,
        highWaterMark: options.highWaterMark, autoClose: options.autoClose
    }));
}
