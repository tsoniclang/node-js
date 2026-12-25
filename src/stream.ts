import { Readable } from "./stream/readable";

export type {
    ReadableSource,
    WritableSink,
    StreamCompletion,
    StreamStage
} from "./stream/contracts";
export { Readable } from "./stream/readable";
export { Writable } from "./stream/writable";
export { Duplex } from "./stream/duplex";
export { Transform } from "./stream/transform/stage";
export { PassThrough } from "./stream/pass-through";
export { pipeline, finished } from "./stream/pipeline";
export { compose } from "./stream/composition";

declare function hostGetDefaultHighWaterMark(objectMode: boolean): float64;
declare function hostSetDefaultHighWaterMark(objectMode: boolean, value: float64): void;

export function getDefaultHighWaterMark(objectMode: boolean): uint32 {
    const found = hostGetDefaultHighWaterMark(objectMode);
    if (found < 0.0 || found > 4294967295.0) {
        throw new Error("ERR_OUT_OF_RANGE: The high-water mark is out of range");
    }
    return uint32(found);
}

export function setDefaultHighWaterMark(objectMode: boolean, value: uint32): void {
    hostSetDefaultHighWaterMark(objectMode, float64(value));
}

export function isDisturbed(stream: Readable): boolean {
    return stream.isDisturbed();
}
