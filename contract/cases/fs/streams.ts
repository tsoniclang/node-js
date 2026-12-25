import { createReadStream, createWriteStream, StreamOptions, WriteStreamOptions, writeFileSync, readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { stdout } from "node:process";

export async function main(): Task<void> {
    writeFileSync("data.txt", "abcdef");
    const fresh = createWriteStream("fresh.txt");
    await fresh.write("created");
    await fresh.end();
    fresh.close();
    if (readFileSync("fresh.txt", "utf8") !== "created") throw new Error("default file");
    let input = new StreamOptions();
    input.start = 1;
    input.end = 3;
    input.highWaterMark = 1;
    const chunk = await text(createReadStream("data.txt", input));
    if (chunk !== "bcd") throw new Error("inclusive byte range");
    let output = new WriteStreamOptions();
    output.flags = "r+";
    output.start = 2;
    const sink = createWriteStream("data.txt", output);
    await sink.write("XY");
    await sink.end();
    sink.close();
    if (readFileSync("data.txt", "utf8") !== "abXYef") throw new Error("write at offset");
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
