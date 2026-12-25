import { watch } from "node:fs/promises";
import { writeFileSync, WatchOptions } from "node:fs";
import { stdout } from "node:process";

async function first(): Task<string> {
    for await (const event of watch("events.txt")) {
        return event.eventType;
    }
    throw new Error("ended before event");
}

export async function main(): Task<void> {
    writeFileSync("events.txt", "first");
    const pending = first();
    writeFileSync("events.txt", "second");
    const event = await move(pending);
    if (event !== "change" && event !== "rename") throw new Error("event");
    try {
        for await (const unexpected of watch("absent")) throw new Error(unexpected.eventType);
        throw new Error("missing");
    } catch (error) {
        if (!error.message.startsWith("ENOENT")) throw move(error);
    }
    let options = new WatchOptions();
    options.recursive = false;
    try {
        for await (const entry of watch("absent", options)) throw new Error(entry.eventType);
        throw new Error("missing file");
    } catch (error) {
        if (!error.message.startsWith("ENOENT")) throw move(error);
    }
    stdout().write("sequence\n");
}
