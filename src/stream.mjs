import stream from "stream";

export function hostGetDefaultHighWaterMark(objectMode) {
    return stream.getDefaultHighWaterMark(objectMode);
}

export function hostSetDefaultHighWaterMark(objectMode, value) {
    stream.setDefaultHighWaterMark(objectMode, value);
}
