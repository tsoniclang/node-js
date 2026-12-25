import { EventEmitter } from "node:events";
import { stdout } from "node:process";

export function main(): void {
    const emitter = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const link = emitter.weak();
    emitter.value.on("item", move((value: string): void => {
        const live = link.upgrade();
        if (live !== null) live.value.removeAllListeners("item");
        stdout().write("first\n");
    }));
    emitter.value.on("item", (value: string): void => { stdout().write("second\n"); });
    emitter.value.emit("item", "run");
    if (emitter.value.emit("item", "again")) throw new Error("removed listeners ran");
    emitter.value.on("throw", (value: string): void => { throw new Error("stop"); });
    emitter.value.on("throw", (value: string): void => { stdout().write("unexpected\n"); });
    try { emitter.value.emit("throw", "x"); }
    catch (error) { stdout().write(error.message + "\n"); }
}
