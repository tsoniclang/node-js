import { createServer, Agent, AgentOptions, ServerOptions, RequestOptions, get } from "node:https";
import { IncomingMessage, ServerResponse, Headers } from "node:http";
import { text } from "node:stream/consumers";
import { stdout } from "node:process";
import { readFileSync } from "node:fs";

async function respond(input: owned<IncomingMessage>, output: owned<ServerResponse>): Task<void> {
    const tag = input.headers.get("x-request");
    if (tag === null || tag !== "hello") throw new Error("request header");
    await output.end("secure");
}

export async function main(): Task<void> {
    const cert = readFileSync("loopback.crt", "utf8");
    const key = readFileSync("loopback.key", "utf8");
    const server = createServer(new ServerOptions(key, cert), respond);
    const address = await server.listen(0, "127.0.0.1");
    let pool = new AgentOptions();
    pool.ca = cert;
    pool.keepAlive = true;
    pool.maxSockets = 1;
    const agent = new Agent(pool);
    let options = new RequestOptions("127.0.0.1", address.port);
    options.servername = "localhost";
    let headers = new Headers();
    headers.set("X-Request", "hello");
    options.headers = move(headers);
    options.agent = agent;
    const first = get(options);
    const second = get(options);
    const reply = await first.response();
    stdout().write(await text(move(reply)) + "\n");
    const again = await second.response();
    stdout().write(await text(move(again)) + "\n");
    const count = await server.getConnections();
    if (count !== 1) throw new Error("pool");
    agent.destroy();
    options.agent = null;
    const untrusted = get(options);
    try {
        const result = await untrusted.response();
    } catch (error) {
        if (error.message.startsWith("DEPTH_ZERO_SELF_SIGNED_CERT")) stdout().write("untrusted\n");
        else throw move(error);
    }
    await server.close();
}
