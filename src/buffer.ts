declare function byteLengthText(text: string, encoding: string): uint32;
declare function encodeText(text: string, encoding: string): uint8[];
declare function transcodeBytes(source: Slice<uint8>, from: string, to: string): uint8[];
declare function isAsciiBytes(data: Slice<uint8>): boolean;
declare function isUtf8Bytes(data: Slice<uint8>): boolean;
declare function maxLengthNative(): uint64;
declare function stringMaxLengthNative(): uint32;

export class Buffer {
    private constructor() {}

    static alloc(size: uint32): uint8[] {
        return Buffer.alloc(size, 0);
    }

    static alloc(size: uint32, fill: uint8): uint8[] {
        checkSize(uint64(size));
        let result: uint8[] = [];
        result.resize(size, fill);
        return move(result);
    }

    static byteLength(text: string): uint32 {
        return byteLengthText(text, "utf8");
    }

    static byteLength(text: string, encoding: string): uint32 {
        return byteLengthText(text, normalizeEncoding(encoding));
    }

    static compare(a: Slice<uint8>, b: Slice<uint8>): int32 {
        for (let i: uint32 = 0; i < a.count && i < b.count; i += 1) {
            if (a[i] < b[i]) return -1;
            if (a[i] > b[i]) return 1;
        }
        if (a.count === b.count) return 0;
        return a.count < b.count ? -1 : 1;
    }

    static concat(chunks: Slice<uint8[]>): uint8[] {
        let size: uint64 = 0;
        for (const chunk of chunks) size += uint64(chunk.count);
        checkSize(size);
        let result: uint8[] = [];
        result.reserve(uint32(size));
        for (const chunk of chunks) {
            for (const byte of chunk) result.add(byte);
        }
        return move(result);
    }

    static equals(a: Slice<uint8>, b: Slice<uint8>): boolean {
        return a.count === b.count && Buffer.compare(a, b) === 0;
    }

    static from(data: Slice<uint8>): uint8[] {
        let result: uint8[] = [];
        result.reserve(data.count);
        for (const byte of data) result.add(byte);
        return move(result);
    }

    static from(text: string): uint8[] {
        return text.toBytes();
    }

    static from(text: string, encoding: string): uint8[] {
        return encodeText(text, normalizeEncoding(encoding));
    }
}

function checkSize(size: uint64): void {
    if (size > 4294967295 || size > maxLength()) throw new Error("ERR_OUT_OF_RANGE: The buffer is too large");
}

export function isAscii(data: Slice<uint8>): boolean { return isAsciiBytes(data); }
export function isUtf8(data: Slice<uint8>): boolean { return isUtf8Bytes(data); }
export function maxLength(): uint64 { return maxLengthNative(); }
export function stringMaxLength(): uint32 { return stringMaxLengthNative(); }

export function transcode(source: Slice<uint8>, from: string, to: string): uint8[] {
    return transcodeBytes(source, transcodeEncoding(from), transcodeEncoding(to));
}

function transcodeEncoding(encoding: string): string {
    const name = normalizeEncoding(encoding);
    if (name === "hex" || name === "base64" || name === "base64url") {
        throw new Error("ERR_INVALID_ARG_VALUE: Unsupported transcode encoding");
    }
    return name;
}

function normalizeEncoding(encoding: string): string {
    const name = encoding.lower();
    if (name === "utf8" || name === "utf-8") return "utf8";
    if (name === "utf16le" || name === "utf-16le" || name === "ucs2" || name === "ucs-2") return "utf16le";
    if (name === "base64" || name === "base64url" || name === "hex" || name === "ascii") return name;
    if (name === "latin1" || name === "binary") return "latin1";
    throw new Error("ERR_UNKNOWN_ENCODING: Unknown encoding: " + encoding);
}
