import { EventEmitter } from "node:events";
import { stdout } from "node:process";

export function main(): void {
    const emitter = new EventEmitter<string>();
    if (emitter.emit("example", "none")) throw new Error("phantom listener");
    const first = emitter.on("example", (value: string): void => { stdout().write("on " + value + "\n"); });
    const second = emitter.once("example", (value: string): void => { stdout().write("once " + value + "\n"); });
    emitter.emit("example", "a");
    emitter.emit("example", "b");
    first.close();
    first.close();
    second.close();
    if (!first.isClosed() || emitter.listenerCount("example") !== 0) throw new Error("still registered");
    if (emitter.emit("example", "c")) throw new Error("closed listener");
    try { emitter.emitError(new Error("boom")); }
    catch (error) { stdout().write(error.message + "\n"); }
}
