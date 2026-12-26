import { MessageChannel, MessagePort, Worker, WorkerOptions, parentPort, isMainThread } from "node:worker_threads";
import { argv, stdout, hrtime } from "node:process";
import { EventEmitter, once } from "node:events";

function child(): void {
    if (argv()[2] === "unread") return;
    const port = parentPort();
    if (port === null) throw new Error("parent");
    for (let i: int32 = 0; i < 1000; i += 1) port.postMessage(`${i}`);
}

async function receive(action: string, expected: int32): Task<void> {
    let options = new WorkerOptions();
    options.argv = [action];
    const worker = new Worker(argv()[1], options);
    const signal = new Shared<EventEmitter<int32>>(new EventEmitter<int32>());
    const send = copy(signal);
    const done = once(signal.value, "exit");
    const count = new Shared<Atomic<int32>>(new Atomic<int32>(0));
    const reader = copy(count);
    const final = copy(count);
    const data = worker.onMessage(move((text: owned<string | uint8[]>, ports: owned<MessagePort[]>): void => {
        const index = reader.value.load();
        if (!is<string>(text) || text !== `${index}` || ports.count !== 0) throw new Error("wrong order");
        reader.value.store(index + 1);
    }));
    const errors = worker.onMessageError((error: Error): void => { throw new Error(error.message); });
    const end = worker.onExit(move((code: int32): void => {
        send.value.emit("exit", code === 0 ? final.value.load() : -1);
    }));
    if (expected > 0) {
        const until = hrtime() + 100000000;
        while (hrtime() < until) {}
    }
    const received = await move(done);
    if (received !== expected || count.value.load() !== expected) throw new Error("exit before message");
    data.close();
    errors.close();
    end.close();
}

export async function main(): Task<void> {
    if (!isMainThread()) {
        child();
        return;
    }
    const channel = new MessageChannel();
    channel.port2.close();
    channel.port1.postMessage("after peer close");
    channel.port1.close();
    await receive("send", 1000);
    await receive("unread", 0);
    stdout().write("1000 before exit\n");
}
