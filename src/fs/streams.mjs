import { createReadStream, createWriteStream } from "fs";
import { coded } from "../internal/transport.mjs";

function open(create, path, options) {
    const config = { flags: options.flags };
    if (options.start !== null) config.start = Number(options.start);
    if (options.end !== null) config.end = Number(options.end);
    if (options.mode !== null) config.mode = options.mode;
    if (options.highWaterMark !== null) config.highWaterMark = options.highWaterMark;
    if (options.autoClose !== null) config.autoClose = options.autoClose;
    try {
        return create(path, config);
    } catch (error) {
        throw coded(error);
    }
}

export function openReadStream(path, options) {
    return open(createReadStream, path, options);
}

export function openWriteStream(path, options) {
    return open(createWriteStream, path, options);
}
