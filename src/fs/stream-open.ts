import { NativeStream } from "../stream/platform";
import { validateMode, validatePosition } from "./from-node";

type StreamConfig = {
    flags: string, start: int64 | null, end: int64 | null, mode: uint32 | null,
    highWaterMark: uint32 | null, autoClose: boolean | null
};

declare function readStream(path: string, options: StreamConfig): NativeStream;
declare function writeStream(path: string, options: StreamConfig): NativeStream;

export function openReadStream(
    path: string, flags: string, start: int64 | null, end: int64 | null,
    highWaterMark: uint32 | null, autoClose: boolean | null
): NativeStream {
    validatePosition(start);
    validatePosition(end);
    return readStream(path, {
        flags: flags, start: start, end: end, mode: null,
        highWaterMark: highWaterMark, autoClose: autoClose
    });
}

export function openWriteStream(
    path: string, flags: string, start: int64 | null, mode: uint32 | null,
    highWaterMark: uint32 | null, autoClose: boolean | null
): NativeStream {
    validatePosition(start);
    if (mode !== null) validateMode(mode);
    return writeStream(path, {
        flags: flags, start: start, end: null, mode: mode,
        highWaterMark: highWaterMark, autoClose: autoClose
    });
}
