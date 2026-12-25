import { createServer } from "node:net";
import { createServer as httpServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { stdout } from "node:process";

async function observe(task: owned<Task<void>>, done: owned<Shared<Atomic<boolean>>>): Task<void> {
    await move(task);
    done.value.store(true);
}

export async function main(): Task<void> {
    const server = createServer();
    await server.closed();
    await server.listen(0, "127.0.0.1");
    const done = new Shared<Atomic<boolean>>(new Atomic<boolean>(false));
    const cancelled = new Shared<Atomic<boolean>>(new Atomic<boolean>(false));
    const first = observe(server.closed(), copy(done));
    {
        const abandoned = observe(server.closed(), copy(cancelled));
    }
    const second = server.closed();
    await wait(5);
    if (done.value.load() || server.address() === null) throw new Error("wait ended early");
    await server.close();
    await move(second);
    await move(first);
    await server.closed();
    if (!done.value.load() || cancelled.value.load()) throw new Error("independent waits");

    const http = httpServer();
    await http.closed();
    await http.listen(0, "127.0.0.1");
    const closed = http.closed();
    const other = http.closed();
    await http.close();
    await move(other);
    await move(closed);
    await http.closed();
    stdout().write("closed\n");
}
