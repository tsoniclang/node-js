import { FSWatcher, mkdirSync, renameSync, watch, WatchEvent, WatchOptions, writeFileSync } from "node:fs";
import { EventEmitter, once } from "node:events";
import { stdout } from "node:process";

function listen(events: owned<Shared<EventEmitter<string>>>, state: owned<Shared<Mutex<FSWatcher | null>>>): FSWatcher {
    const output = move(events);
    const owner = state.weak();
    let options = new WatchOptions();
    options.recursive = true;
    return watch("tree", options, move((event: WatchEvent): void => {
        const name = event.filename ?? "";
        if (name === "stop") {
            const live = owner.upgrade();
            if (live === null) throw new Error("no owner");
            using guard = live.value.lock();
            if (guard.value !== null) guard.value.close();
        }
        output.value.emit(name, event.eventType);
    }));
}

export async function main(): Task<void> {
    mkdirSync("tree");
    mkdirSync("tree/first");
    writeFileSync("tree/first/file", "old");
    const state = new Shared<Mutex<FSWatcher | null>>(new Mutex<FSWatcher | null>(null));
    const events = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const watcher = listen(copy(events), copy(state));
    const other = watcher.onChange((event: WatchEvent): void => {
        if ((event.filename ?? "") === "stop") throw new Error("change after close");
    });
    {
        using guard = state.value.lock();
        guard.value = move(watcher);
    }
    const changed = once(events.value, "first/file");
    writeFileSync("tree/first/file", "new");
    if (await move(changed) !== "change") throw new Error("existing file");
    const created = once(events.value, "second");
    mkdirSync("tree/second");
    if (await move(created) !== "rename") throw new Error("new directory");
    const nested = once(events.value, "second/note");
    writeFileSync("tree/second/note", "note");
    if ((await move(nested)).isEmpty) throw new Error("new subtree");
    const renamed = once(events.value, "moved");
    renameSync("tree/second", "tree/moved");
    if (await move(renamed) !== "rename") throw new Error("directory rename");
    const moved = once(events.value, "moved/next");
    writeFileSync("tree/moved/next", "next");
    if ((await move(moved)).isEmpty) throw new Error("moved subtree");
    const stop = once(events.value, "stop");
    writeFileSync("tree/stop", "stop");
    await move(stop);
    other.close();
    stdout().write("recursive watch ok\n");
}
