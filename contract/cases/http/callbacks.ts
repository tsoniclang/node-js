import { createServer, request, IncomingMessage, ServerResponse, RequestOptions } from "node:http";
import { EventEmitter, once } from "node:events";
import { connect } from "node:net";
import { stdout } from "node:process";
import { Duplex } from "node:stream";

async function respond(input: owned<IncomingMessage>, output: owned<ServerResponse>): Task<void> {
    const path = input.url ?? "";
    if (path === "/fail") throw new Error("request failed");
    if (path === "/wait") {
        await input.read();
        return;
    }
    await output.end("reply");
}

async function upgrade(input: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>): Task<void> {
    if ((input.url ?? "") === "/reject") throw new Error("upgrade rejected");
    await socket.write("HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: test\r\n\r\n");
    await socket.end();
}

async function receive(input: owned<IncomingMessage>): Task<void> {
    throw new Error("response failed");
}

async function clientError(port: uint32, path: string, expected: string): Task<void> {
    let options = new RequestOptions("127.0.0.1", port);
    options.path = path;
    const client = request(options);
    const events = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const post = copy(events);
    const observed = once(events.value, "fault");
    const listener = client.onError(move((error: Error): void => {
        post.value.emit("fault", error.message);
    }));
    if (path === "/upgrade") {
        client.setHeader("Connection", "Upgrade");
        client.setHeader("Upgrade", "test");
        client.onUpgrade(async (input: owned<IncomingMessage>, socket: owned<Duplex>, data: owned<uint8[]>): Task<void> => {
            throw new Error("client upgrade failed");
        });
    } else if (path === "/wait") {
        client.onTimeout(async (): Task<void> => { throw new Error("client timeout"); });
        client.setTimeout(30);
        client.setHeader("Content-Length", "1");
    } else {
        const removed = client.onResponse(async (input: owned<IncomingMessage>): Task<void> => {
            throw new Error("removed callback");
        });
        removed.close();
        client.onResponse(receive);
    }
    if (path === "/wait") client.flushHeaders();
    else await client.end();
    const actual = await move(observed);
    if (actual !== expected) throw new Error("wrong client error " + actual);
    listener.close();
    client.close();
}

export async function main(): Task<void> {
    const server = createServer(respond);
    const events = new Shared<EventEmitter<string>>(new EventEmitter<string>());
    const failures = copy(events);
    const reported = server.onError(move((error: Error): void => {
        failures.value.emit("failure", error.message);
    }));
    server.onUpgrade(upgrade);
    const address = await server.listen(0, "127.0.0.1");
    const port = address.port;
    const bad = once(events.value, "failure");
    const first = await connect(port, "127.0.0.1");
    await first.write("GET /fail HTTP/1.1\r\nHost: localhost\r\n\r\n");
    if ((await move(bad)) !== "request failed") throw new Error("wrong server failure");
    first.close();

    const denied = once(events.value, "failure");
    const second = await connect(port, "127.0.0.1");
    await second.write("GET /reject HTTP/1.1\r\nHost: localhost\r\nConnection: Upgrade\r\nUpgrade: test\r\n\r\n");
    if ((await move(denied)) !== "upgrade rejected") throw new Error("wrong upgrade failure");
    second.close();
    await clientError(port, "/reply", "response failed");
    await clientError(port, "/upgrade", "client upgrade failed");
    await clientError(port, "/wait", "client timeout");

    const expired = once(events.value, "expired");
    const publish = copy(events);
    server.onTimeout(move((socket: Duplex): void => {
        publish.value.emit("expired", "expired");
    }));
    server.setTimeout(30);
    const idle = await connect(port, "127.0.0.1");
    if ((await move(expired)) !== "expired") throw new Error("server timeout");
    idle.close();
    reported.close();
    await server.close();
    stdout().write("callback failures and timeouts\n");
}
