import { Buffer, transcode, isAscii, isUtf8, maxLength, stringMaxLength } from "node:buffer";
import { stdout } from "node:process";
export function main(): void {
    let input: uint8[] = [0xff, 65, 66, 0xff];
    const copyBytes = Buffer.from(input.slice(1, 3));
    input[1] = 90;
    if (!Buffer.equals(copyBytes, Buffer.from("AB", "ASCII")) || !isAscii(copyBytes)) throw new Error("copy");
    if (isUtf8(input) || !isUtf8(input.slice(1, 3))) throw new Error("utf8");
    if (Buffer.compare(copyBytes, Buffer.from("A")) !== 1) throw new Error("prefix");
    if (Buffer.byteLength("𝄞€A") !== 8) throw new Error("UTF-8 length");
    const parts: uint8[][] = [Buffer.alloc(2), Buffer.from("A"), Buffer.alloc(2, 66)];
    const result = Buffer.concat(parts.slice(1, 3));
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
