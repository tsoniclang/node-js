import { watch, WatchEvent, WatchOptions, writeFileSync } from "node:fs";
import { EventEmitter, once } from "node:events";
import { stdout } from "node:process";

export async function main(): Task<void> {
    writeFileSync("events.txt", "begin");
    const signal = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const link = signal.weak();
    const watcher = watch("events.txt", move((event: WatchEvent): void => {
        const live = link.upgrade();
        if (live !== null) live.value.emit("received", event.eventType);
    }));
    const second = watcher.onChange((event: WatchEvent): void => {
        throw new Error("removed");
    });
    second.close();
    const failure = watcher.onError((error: Error): void => {
        throw new Error(error.message);
    });
    const waiting = once(signal.value, "received");
    writeFileSync("events.txt", "changed");
    const event = await move(waiting);
    if (event !== "change" && event !== "rename") throw new Error("wrong event");
    watcher.close();
    watcher.close();
    failure.close();
    if (!watcher.isClosed() || !second.isClosed()) throw new Error("watch still open");
    try {
        watch("missing", (event: WatchEvent): void => { throw new Error("unexpected change"); });
        throw new Error("missing");
    } catch (error) {
        if (!error.message.startsWith("ENOENT")) throw move(error);
    }
    await optionsChange();
    stdout().write("watch\n");
}

async function optionsChange(): Task<void> {
    let options = new WatchOptions();
    options.persistent = false;
    const signal = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const link = signal.weak();
    const watcher = watch("events.txt", options, move((event: WatchEvent): void => {
        if ((event.filename ?? "") !== "events.txt") {
            throw new Error("wrong filename");
        }
        const live = link.upgrade();
        if (live === null) throw new Error("signal gone");
        live.value.emit("received", event.eventType);
    }));
    if (watcher.isClosed()) throw new Error("watcher closed early");
    const waiting = once(signal.value, "received");
    writeFileSync("events.txt", "second");
    const eventType = await move(waiting);
    if (eventType !== "change") throw new Error("wrong eventType");
    watcher.close();
    if (!watcher.isClosed()) throw new Error("watcher still open");
}
