import { Buffer, transcode, isAscii, isUtf8, maxLength, stringMaxLength } from "node:buffer";
import { stdout } from "node:process";

function expectTranscodeError(input: Slice<uint8>, from: string, to: string, prefix: string): void {
    let failed = false;
    try {
        transcode(input, from, to);
    } catch (error) {
        failed = true;
        if (!error.message.startsWith(prefix)) throw move(error);
    }
    if (!failed) throw new Error("expected transcode failure");
}

function checkOrderAndConversion(): void {
    const a = Buffer.from("A", "utf8");
    const ab = Buffer.from("AB", "utf8");
    const b = Buffer.from("B", "utf8");
    if (Buffer.compare(a, ab) !== -1) throw new Error("A vs AB");
    if (Buffer.compare(ab, a) !== 1) throw new Error("AB vs A");
    if (Buffer.compare(a, b) !== -1) throw new Error("A vs B");
    if (Buffer.compare(b, a) !== 1) throw new Error("B vs A");

    const latin = Buffer.from("ÿ", "latin1");
    const binary = Buffer.from("ÿ", "binary");
    if (latin.count !== 1 || latin[0] !== 255) throw new Error("latin1");
    if (binary.count !== 1 || binary[0] !== 255) throw new Error("binary");

    if (Buffer.byteLength("é", "unlisted") !== 2) throw new Error("length fallback");
    if (!Buffer.equals(Buffer.from("é", ""), Buffer.from("é"))) throw new Error("default from");
    const empty: uint8[] = [];
    if (transcode(empty, "unlisted", "hex").count !== 0) throw new Error("empty transcode");
    expectTranscodeError(a, "unlisted", "utf8", "U_ILLEGAL_ARGUMENT_ERROR:");

    const invalidU16: uint8[] = [255];
    expectTranscodeError(invalidU16, "utf16le", "utf8", "U_INVALID_CHAR_FOUND:");
    const invalidUtf8: uint8[] = [128];
    expectTranscodeError(invalidUtf8, "utf8", "utf16le", "U_INVALID_CHAR_FOUND:");

    expectTranscodeError(a, "hex", "utf8", "U_ILLEGAL_ARGUMENT_ERROR:");
    expectTranscodeError(a, "utf8", "base64", "U_ILLEGAL_ARGUMENT_ERROR:");
    expectTranscodeError(a, "base64url", "ascii", "U_ILLEGAL_ARGUMENT_ERROR:");
}

export function main(): void {
    checkOrderAndConversion();
    let input: uint8[] = [0xff, 65, 66, 0xff];
    const copyBytes = Buffer.from(input.slice(1, 3));
    input[1] = 90;
    if (!Buffer.equals(copyBytes, Buffer.from("AB", "ASCII")) || !isAscii(copyBytes)) throw new Error("copy");
    if (isUtf8(input) || !isUtf8(input.slice(1, 3))) throw new Error("utf8");
    if (Buffer.compare(copyBytes, Buffer.from("A")) !== 1) throw new Error("prefix");
    if (Buffer.byteLength("𝄞€A") !== 8) throw new Error("UTF-8 length");
    let parts: uint8[][] = [Buffer.alloc(2), Buffer.from("A"), Buffer.alloc(2, 66)];
    const result = Buffer.concat(parts.slice(1, 3));
    parts[1][0] = 90;
    if (!Buffer.equals(result, Buffer.from("ABB"))) throw new Error("concat");
    const blank: uint8[][] = [];
    if (Buffer.concat(blank).count !== 0) throw new Error("empty");
    if (Buffer.byteLength("€", "utf-8") !== 3 || Buffer.byteLength("𝄞", "UCS-2") !== 4) throw new Error("length");
    if (!Buffer.equals(transcode(copyBytes, "utf8", "ucs2"), Buffer.from("AB", "utf16le"))) throw new Error("transcode");
    if (!Buffer.equals(Buffer.from("QUI=", "base64"), copyBytes)) throw new Error("base64");
    if (!Buffer.equals(Buffer.from("4142!1", "hex"), copyBytes)) throw new Error("hex");
    if (maxLength() === 0 || stringMaxLength() === 0) throw new Error("limits");
    try { const bad = Buffer.from("test", "invalid"); }
    catch (error) { if (error.message.startsWith("ERR_UNKNOWN_ENCODING")) stdout().write("ok\n"); }
}
