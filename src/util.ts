import type { EnvironmentEntry } from "./internal/environment";
import { stripVTControlCharacters as stripVTText } from "util";
import {
    FormatOptions,
    formatParts,
    formatWithOptionsParts,
    inspectBytesValue,
    inspectNumbersValue,
    inspectTextValue
} from "./util/format";
import {
    parseArgs as parseArgsText,
    ParseArgsOptionsConfig,
    ParseArgsResult
} from "./util/args";
export { FormatOptions } from "./util/format";
export { ParseArgsOption, ParseArgsOptionsConfig, ParseArgsResult } from "./util/args";

declare function applyStyle(formats: Slice<string>, text: string): string;

declare function environmentEntries(content: string): EnvironmentEntry[];

declare class NativeTextDecoder implements ImplicitlyCopyable {
}

declare function nativeCreateTextDecoder(
    label: string,
    fatal: boolean,
    ignoreBOM: boolean
): NativeTextDecoder;
declare function nativeDecoderEncoding(decoder: NativeTextDecoder): string;
declare function nativeDecoderFatal(decoder: NativeTextDecoder): boolean;
declare function nativeDecoderIgnoreBOM(decoder: NativeTextDecoder): boolean;
declare function nativeDecode(decoder: NativeTextDecoder): string;
declare function nativeDecodeInput(
    decoder: NativeTextDecoder,
    input: Slice<uint8>,
    stream: boolean
): string;
declare function nativeEncode(text: string): uint8[];
type NativeCounts = { read: uint32, written: uint32 };
declare function nativeEncodeInto(text: string, destination: mut<Slice<uint8>>): NativeCounts;

export class TextEncodeIntoResult {
    readonly read: uint32;
    readonly written: uint32;

    constructor(read: uint32, written: uint32) {
        this.read = read;
        this.written = written;
    }
}

export class TextEncoder {
    readonly encoding: string;

    constructor() {
        this.encoding = "utf-8";
    }

    encode(text: string): uint8[] {
        return nativeEncode(text);
    }

    encodeInto(text: string, destination: mut<Slice<uint8>>): TextEncodeIntoResult {
        const counts = nativeEncodeInto(text, destination);
        return new TextEncodeIntoResult(counts.read, counts.written);
    }
}

export class TextDecoder {
    private readonly decoder: NativeTextDecoder;
    readonly encoding: string;
    readonly fatal: boolean;
    readonly ignoreBOM: boolean;

    constructor(label: string | null, fatal: boolean | null, ignoreBOM: boolean | null) {
        const canonical = normalizeDecoderLabel(label);
        const handle = nativeCreateTextDecoder(canonical, fatal ?? false, ignoreBOM ?? false);
        this.encoding = nativeDecoderEncoding(handle);
        this.fatal = nativeDecoderFatal(handle);
        this.ignoreBOM = nativeDecoderIgnoreBOM(handle);
        this.decoder = move(handle);
    }

    decode(this: mut<TextDecoder>): string {
        return nativeDecode(this.decoder);
    }

    decode(this: mut<TextDecoder>, data: Slice<uint8>): string {
        return nativeDecodeInput(this.decoder, data, false);
    }

    decode(this: mut<TextDecoder>, data: Slice<uint8>, stream: boolean): string {
        return nativeDecodeInput(this.decoder, data, stream);
    }
}

export function format(template: string, ...parts: Slice<string>): string {
    return formatParts(template, parts);
}

export function formatWithOptions(options: FormatOptions, template: string, ...parts: Slice<string>): string {
    return formatWithOptionsParts(options, template, parts);
}

export function inspect(value: string): string {
    return inspectTextValue(value, new FormatOptions());
}

export function inspect(value: string, options: FormatOptions): string {
    return inspectTextValue(value, options);
}

export function inspect(value: Slice<uint8>): string {
    return inspectBytesValue(value, new FormatOptions());
}

export function inspect(value: Slice<uint8>, options: FormatOptions): string {
    return inspectBytesValue(value, options);
}

export function inspect(value: Slice<float64>): string {
    return inspectNumbersValue(value, new FormatOptions());
}

export function inspect(value: Slice<float64>, options: FormatOptions): string {
    return inspectNumbersValue(value, options);
}

export function isDeepStrictEqual(actual: string, expected: string): boolean {
    return actual === expected;
}

export function isDeepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>): boolean {
    if (actual.count !== expected.count) {
        return false;
    }
    for (let i: uint32 = 0; i < actual.count; i += 1) {
        if (actual[i] !== expected[i]) {
            return false;
        }
    }
    return true;
}

export function parseArgs(config: ParseArgsOptionsConfig, args: Slice<string>): ParseArgsResult {
    return parseArgsText(config, args);
}

export function parseEnv(content: string): Map<string, string> {
    const entries = environmentEntries(content);
    let result = new Map<string, string>();
    for (const entry of entries) result.set(entry.name, entry.value);
    return move(result);
}

export function stripVTControlCharacters(text: string): string {
    return stripVTText(text);
}

export function styleText(format: string, text: string): string {
    const formats: string[] = [format];
    return applyStyle(formats, text);
}

export function styleText(formats: Slice<string>, text: string): string {
    return applyStyle(formats, text);
}

export function toUSVString(text: string): string {
    // Tsonic strings already contain only Unicode scalar values.
    return text;
}

function normalizeDecoderLabel(label: string | null): string {
    if (label === null) {
        return "utf-8";
    }
    if (label === "utf-8" || label === "utf8") {
        return "utf-8";
    }
    if (label === "utf-16le") {
        return "utf-16le";
    }
    if (label === "utf-16be") {
        return "utf-16be";
    }
    if (label === "latin1" || label === "ascii") {
        return "windows-1252";
    }
    if (label === "windows-1252") {
        return "windows-1252";
    }
    throw new Error("ERR_ENCODING_NOT_SUPPORTED: The encoding is not supported");
}
