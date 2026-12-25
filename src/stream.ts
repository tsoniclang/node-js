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
    const converted = uint32(found);
    if (float64(converted) !== found) {
        throw new Error("ERR_OUT_OF_RANGE: The high-water mark must be an integer");
    }
    return converted;
}

export function setDefaultHighWaterMark(objectMode: boolean, value: uint32): void {
    try {
        hostSetDefaultHighWaterMark(objectMode, float64(value));
    } catch (error) {
        const text = copy(error.message);
        if (text.startsWith("ERR_OUT_OF_RANGE")) {
            throw new Error(move(text));
        }
        throw new Error("ERR_OUT_OF_RANGE: " + text);
    }
}

export function isDisturbed(stream: Readable): boolean {
    return stream.isDisturbed();
}
