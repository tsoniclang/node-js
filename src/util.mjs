import { parseEnv, styleText } from "util";

export function applyStyle({ data, start, count }, text) {
    const names = start === 0 && count === data.length ? data : data.slice(start, start + count);
    try { return styleText(names, text, { validateStream: false }); }
    catch (error) { throw errorWithCode(error, "ERR_INVALID_ARG_VALUE"); }
}

export function environmentEntries(content) {
    return Object.entries(parseEnv(content)).map(([name, value]) => ({ name, value }));
}

function errorWithCode(error, fallbackCode) {
    let code = fallbackCode;
    if (error !== null && typeof error === "object" && typeof error.code === "string") {
        code = error.code;
    }
    let message = "operation failed";
    if (error !== null && typeof error === "object" && typeof error.message === "string") {
        message = error.message;
    } else if (typeof error === "string") {
        message = error;
    }
    return new Error(code + ": " + message);
}

export function nativeCreateTextDecoder(label, fatal, ignoreBOM) {
    try {
        return new TextDecoder(label, { fatal: fatal, ignoreBOM: ignoreBOM });
    } catch (error) {
        throw errorWithCode(error, "ERR_ENCODING_NOT_SUPPORTED");
    }
}

export function nativeDecoderEncoding(decoder) {
    return decoder.encoding;
}

export function nativeDecoderFatal(decoder) {
    return decoder.fatal;
}

export function nativeDecoderIgnoreBOM(decoder) {
    return decoder.ignoreBOM;
}

export function nativeDecode(decoder) {
    try {
        return decoder.decode();
    } catch (error) {
        throw errorWithCode(error, "ERR_ENCODING_INVALID_ENCODED_DATA");
    }
}

export function nativeDecodeInput(decoder, input, stream) {
    try {
        return decoder.decode(input, { stream: stream });
    } catch (error) {
        throw errorWithCode(error, "ERR_ENCODING_INVALID_ENCODED_DATA");
    }
}

export function nativeEncode(text) {
    return new TextEncoder().encode(text);
}

export function nativeEncodeInto(text, destination) {
    const counts = new TextEncoder().encodeInto(text, destination);
    return { read: counts.read, written: counts.written };
}
