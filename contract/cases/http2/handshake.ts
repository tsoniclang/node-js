import { createServer, Socket } from "node:net";
import { connect } from "node:http2";
import { EventEmitter, once } from "node:events";
import { stdout } from "node:process";

async function abandon(port: uint32, first: owned<Task<string>>): Task<void> {
    const pending = connect(`http://127.0.0.1:${port}`);
    const started = await move(first);
    if (started !== "started") throw new Error("started");
}

export async function main(): Task<void> {
    const events = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const notify = copy(events);
    const server = createServer();
    const listener = server.onConnection(move(async (socket: owned<Socket>): Task<void> => {
        const signal = copy(notify);
        let started = false;
        try {
            while (true) {
                const chunk = await socket.read();
                if (chunk === null) break;
                if (chunk.count > 0 && !started) {
                    started = true;
                    signal.value.emit("ready", "started");
                }
            }
        } catch (error) {
            if (!error.message.startsWith("ECONNRESET:")) {
                throw move(error);
            }
        }
        signal.value.emit("ended", "closed");
        socket.close();
    }));

    const address = await server.listen(0, "127.0.0.1");
    const ready = once(events.value, "ready");
    const ended = once(events.value, "ended");
    await abandon(address.port, move(ready));
    const endedText = await move(ended);
    if (endedText !== "closed") throw new Error("ended");
    listener.close();
    await server.close();
    stdout().write("http2-handshake ok\n");
}
