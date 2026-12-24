import { Console, ConsoleOptions } from "node:console";
import { PassThrough, Writable } from "node:stream";
import { text } from "node:stream/consumers";
import { stdout } from "node:process";

export async function main(): Task<void> {
    const captured = new PassThrough();
    const out = new Writable(copy(captured));
    let options = new ConsoleOptions();
    options.stdout = copy(out);
    options.colorMode = "always";
    const client = new Console(options);
    client.time("work");
    await client.timeLog("work", "phase %s", "two");
    await client.timeEnd("work");
    try {
        await client.timeEnd("work");
        throw new Error("removed timer was found");
    } catch (error) {
        if (!error.message.startsWith("ERR_INVALID_ARG_VALUE:")) throw move(error);
    }
    await client.clear();
    await client.dir("bright");
    await client.group("group");
    await client.log("one\ntwo");
    await client.groupEnd();
    await out.end();
    const value = await text(copy(captured));
    const lines = value.split("\n");
    if (lines.count !== 7) throw new Error("line count " + value);
    if (!lines[0].startsWith("work: ") || !lines[0].endsWith("ms phase two")) throw new Error("log");
    if (!lines[1].startsWith("work: ") || !lines[1].endsWith("ms")) throw new Error("end");
    if (!lines[2].startsWith("\u001b[")) throw new Error("missing color");
    if (lines[3] !== "group" || lines[4] !== "  one" || lines[5] !== "  two") throw new Error("indentation");
    out.close();
    captured.close();
    stdout().write("timers and colors\n");
}
