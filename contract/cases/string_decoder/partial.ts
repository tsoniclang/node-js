import { StringDecoder } from "node:string_decoder";
import { stdout } from "node:process";
export function main(): void {
    let decoder = new StringDecoder();
    const head: uint8[] = [0, 0xE2, 0x82, 0];
    const tail: uint8[] = [0xAC];
    if (decoder.write(head.slice(1, 3)) !== "") throw new Error("partial");
    if (decoder.end(tail) !== "€") throw new Error("end");
    if (decoder.write(head.slice(1, 3)) !== "" || decoder.end() !== "�") throw new Error("flush");
    let hex = new StringDecoder("HEX");
    if (hex.end(tail) !== "ac") throw new Error("encoding");
    try { new StringDecoder("unknown-codec"); }
    catch (error) { if (error.message.startsWith("ERR_UNKNOWN_ENCODING:")) stdout().write("decoder ok\n"); }
}
