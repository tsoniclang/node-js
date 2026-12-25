import { GlobOptions, globSync, utimesSync, createReadStream, createWriteStream, StreamOptions, WriteStreamOptions, writeFileSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { text } from "node:stream/consumers";
import { stdout } from "node:process";

export async function main(): Task<void> {
    writeFileSync("data.txt", "abcdef");
    if (readFileSync("data.txt", "ASCII") !== "abcdef") throw new Error("ascii");
    if (readFileSync("data.txt", "utf16le") !== "扡摣晥") throw new Error("utf16le");
    if (await readFile("data.txt", "base64") !== "YWJjZGVm") throw new Error("base64");
    const unknown = readFile("data.txt", "unknown");
    try { await move(unknown); throw new Error("invalid encoding"); }
    catch (error) { if (!error.message.startsWith("ERR_INVALID_ARG_VALUE")) throw move(error); }
    const fresh = createWriteStream("fresh.txt");
    await fresh.write("created");
    await fresh.end();
    fresh.close();
    if (readFileSync("fresh.txt", "utf8") !== "created") throw new Error("default file");
    let input = new StreamOptions();
    const found = globSync("*.txt", new GlobOptions());
    if (found.count !== 2) throw new Error("glob count");
    if (!((found[0] === "fresh.txt" && found[1] === "data.txt") ||
        (found[0] === "data.txt" && found[1] === "fresh.txt"))) throw new Error("glob defaults");
    try {
        createReadStream("bad\x00file");
        throw new Error("accepted invalid path");
    } catch (error) {
        if (!error.message.startsWith("ERR_INVALID_ARG_VALUE:")) throw move(error);
    }
    try {
        const zero = float64(found.count - 2);
        utimesSync("data.txt", zero / zero, 0.0);
        throw new Error("accepted nonfinite time");
    } catch (error) {
        if (!error.message.startsWith("ERR_INVALID_ARG_VALUE:")) throw move(error);
    }
    input.autoClose = true;
    input.flags = "r+";
    input.encoding = "UTF-8";
    input.start = 1;
    input.end = 3;
    input.highWaterMark = 1;
    const chunk = await text(createReadStream("data.txt", input));
    if (chunk !== "bcd") throw new Error("inclusive byte range");
    let output = new WriteStreamOptions();
    output.flags = "r+";
    output.encoding = "utf8";
    output.mode = 65535;
    output.start = 2;
    const sink = createWriteStream("data.txt", output);
    await sink.write("XY");
    await sink.end();
    sink.close();
    if (readFileSync("data.txt", "utf8") !== "abXYef") throw new Error("write at offset");
    output.encoding = "latin1";
    try { createWriteStream("data.txt", output); throw new Error("byte stream encoding"); }
    catch (error) { if (!error.message.startsWith("ERR_INVALID_ARG_VALUE")) throw move(error); }
    input.end = 0;
    try {
        createReadStream("data.txt", input);
        throw new Error("reversed range");
    } catch (error) {
        if (!error.message.startsWith("ERR_OUT_OF_RANGE")) throw move(error);
    }
    try {
        await text(createReadStream("missing"));
        throw new Error("missing stream");
    } catch (error) {
        if (!error.message.startsWith("ENOENT")) throw move(error);
    }
    stdout().write("stream ranges\n");
}
