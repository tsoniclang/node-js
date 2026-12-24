import { EventEmitter, once } from "node:events";
import { stdout } from "node:process";

function cancel(emitter: EventEmitter<string>): void {
    const unused = once(emitter, "word");
    if (emitter.listenerCount("word") !== 1) throw new Error("registration");
}

export async function main(): Task<void> {
    const emitter = new EventEmitter<string>();
    cancel(emitter);
    if (emitter.listenerCount("word") !== 0) throw new Error("cancelled task retained");
    const first = once(emitter, "word");
    const second = once(emitter, "word");
    emitter.emit("word", "both");
    const a = await move(first);
    const b = await move(second);
    if (emitter.listenerCount("word") !== 0) throw new Error("once retained");
    stdout().write(a + "/" + b + "\n");
}
