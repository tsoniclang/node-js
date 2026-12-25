import { coded, subscribe } from "../events/transport.mjs";
import { headerObject, headersToArrays } from "../http/base-native.mjs";
export { finishedSocket as finishedStream } from "../net.mjs";

export function respond(stream, names, values, endStream, waitForTrailers) {
    try {
        const headers = headerObject(names, values);
        const options = { endStream: endStream };
        if (waitForTrailers !== null) {
            options.waitForTrailers = waitForTrailers;
        }
        stream.respond(headers, options);
    } catch (error) {
        throw coded(error);
    }
}

export function additionalHeaders(stream, names, values) {
    try {
        stream.additionalHeaders(headerObject(names, values));
    } catch (error) {
        throw coded(error);
    }
}

export function sendTrailers(stream, names, values) {
    try {
        stream.sendTrailers(headerObject(names, values));
    } catch (error) {
        throw coded(error);
    }
}

export function http2Stream(stream) {
    return stream;
}

export function closeStreamWithCode(stream, code) {
    try {
        if (!stream.closed && !stream.destroyed) {
            stream.close(code);
        }
    } catch (error) {
        throw coded(error);
    }
}

export function setStreamTimeout(stream, milliseconds) {
    try {
        stream.setTimeout(milliseconds);
    } catch (error) {
        throw coded(error);
    }
}

export function streamId(stream) {
    return stream.id ?? 0;
}

export function streamClosed(stream) { return stream.closed === true; }
export function streamDestroyed(stream) { return stream.destroyed === true; }

export function onStreamResponse(stream, sink) { return subscribe(stream, "response", (headers) => sink(headersToArrays(headers))); }
export function onStreamTrailers(stream, sink) { return subscribe(stream, "trailers", (trailers) => sink(headersToArrays(trailers))); }
export function onStreamWantTrailers(stream, sink) { return subscribe(stream, "wantTrailers", () => sink()); }
export function onStreamTimeout(stream, sink) { return subscribe(stream, "timeout", () => sink()); }
export function onStreamError(stream, sink) { return subscribe(stream, "error", (error) => sink(coded(error))); }
export function onStreamClose(stream, sink) { return subscribe(stream, "close", () => sink()); }
