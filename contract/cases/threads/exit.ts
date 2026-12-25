import { Worker, WorkerOptions, isMainThread, parentPort, workerData } from "node:worker_threads";
import { stdout } from "node:process";
import { EventEmitter, once } from "node:events";
import { text } from "node:stream/consumers";

export async function main(): Task<void> {
    if (!isMainThread()) {
        const data = workerData();
        if (!is<string>(data)) throw new Error("missing data");
        const first = parentPort();
        const second = parentPort();
        if (first === null || second === null) throw new Error("missing parent");
        first.close();
        if (!second.isClosed()) throw new Error("aliases disagree");
        second.close();
        stdout().write(data);
        return;
    }
    const signal = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const exitLink = signal.weak();
    let options = new WorkerOptions();
    options.workerData = "stdout from worker";
    options.stdout = true;
    const worker = new Worker("./out/js/start.mjs", options);
    const exit = worker.onExit(move((code: int32): void => {
        const live = exitLink.upgrade();
        if (live !== null) live.value.emit("exit", code === 0 ? "ok" : "error");
    }));
    const done = once(signal.value, "exit");
    const output = await text(copy(worker.stdout));
    const code = await move(done);
    if (code !== "ok" || output !== "stdout from worker") throw new Error("exit");
    exit.close();
    try {
        await worker.terminate();
        throw new Error("terminated an exited worker");
    } catch (error) {
        if (!error.message.startsWith("ERR_WORKER_ALREADY_TERMINATED")) throw move(error);
    }
    stdout().write(output + "\n");
    const errorLink = signal.weak();
    const missing = new Worker("./absent.mjs");
    const fail = missing.onError(move((error: Error): void => {
        const live = errorLink.upgrade();
        if (live !== null) live.value.emit("missing", error.message);
    }));
    const problem = await once(signal.value, "missing");
    if (!problem.startsWith("MODULE_NOT_FOUND:") && !problem.startsWith("ERR_MODULE_NOT_FOUND:")) {
        throw new Error(problem);
    }
    fail.close();
    stdout().write("missing entry\n");
}
