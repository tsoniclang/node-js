import { createServer, Server, ServerOptions, request, RequestOptions } from "node:https";
import { IncomingMessage, ServerResponse } from "node:http";
import { readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { stdout } from "node:process";

async function respond(input: owned<IncomingMessage>, output: owned<ServerResponse>): Task<void> {
    if (input.method === null || input.method !== "GET") throw new Error("method");
    if (input.url === null || input.url !== "/choice") throw new Error("url");
    const host = input.headers.get("host");
    if (host === null || !host.startsWith("127.0.0.1:")) throw new Error("host");
    output.setStatusCode(200);
    await output.end("headers");
}

function renew(server: Server, key: string, cert: string): void {
    let keys = server.getTicketKeys();
    keys[0] = keys[0] === 0 ? uint8(1) : uint8(0);
    let replacement = new ServerOptions(key, cert);
    replacement.ticketKeys = [...keys];
    server.setSecureContext(replacement);
    const installed = server.getTicketKeys();
    if (installed.count !== keys.count) throw new Error("replacement size");
    for (let index: uint32 = 0; index < keys.count; index += 1) {
        if (keys[index] !== installed[index]) throw new Error("replacement keys");
    }
}

export async function main(): Task<void> {
    const cert = readFileSync("loopback.crt", "utf8");
    const key = readFileSync("loopback.key", "utf8");
    let serverOptions = new ServerOptions(key, cert);
    const first = createServer(new ServerOptions(key, cert));
    const ticket = first.getTicketKeys();
    serverOptions.ticketKeys = [...ticket];
    serverOptions.keepAliveTimeout = 3000;
    serverOptions.headersTimeout = 5000;
    serverOptions.requestTimeout = 10000;
    serverOptions.maxHeadersCount = 32;
    serverOptions.maxRequestsPerSocket = 2;
    const server = createServer(move(serverOptions));
    const transferred = server.getTicketKeys();
    if (ticket.count === 0 || transferred.count !== ticket.count) throw new Error("ticket length");
    for (let index: uint32 = 0; index < ticket.count; index += 1) {
        if (ticket[index] !== transferred[index]) throw new Error("lost ticket bytes");
    }
    renew(server, key, cert);
    const token = server.onRequest(respond);
    const address = await server.listen(0, "127.0.0.1");
    let requestOptions = new RequestOptions("127.0.0.1", address.port);
    requestOptions.method = "GET";
    requestOptions.path = "/choice";
    requestOptions.timeout = 5000;
    requestOptions.setHost = true;
    requestOptions.ca = cert;
    requestOptions.servername = "localhost";
    const client = request(requestOptions);
    await client.end();
    const reply = await client.response();
    if (reply.statusCode === null || reply.statusCode !== 200) throw new Error("status");
    const body = await text(move(reply));
    if (body !== "headers") throw new Error("body");
    token.close();
    await server.close();
    stdout().write("secure-headers ok\n");
}
