import { watch, WatchEvent, writeFileSync } from "node:fs";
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
        watch("missing", (event: WatchEvent): void => {});
        throw new Error("missing");
    } catch (error) {
        if (!error.message.startsWith("ENOENT")) throw move(error);
    }
    stdout().write("watch\n");
}
