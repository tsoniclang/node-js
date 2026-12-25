import { createServer, connect, ServerHttp2Stream } from "node:http2";
import { Headers } from "node:http";
import { stdout } from "node:process";

async function respond(stream: owned<ServerHttp2Stream>, headers: owned<Headers>): Task<void> {
    const method = headers.get(":method");
    const path = headers.get(":path");
    if (method === null || method !== "GET" || path === null || path !== "/") throw new Error("request");
    let reply = new Headers();
    reply.set(":status", "200");
    stream.respond(reply);
    const bytes: uint8[] = [0x61, 0xe2];
    await stream.end(move(bytes));
}

export async function main(): Task<void> {
    const server = createServer();
    server.setTimeout(5000);
    const listener = server.onStream(respond);
    const address = await server.listen(0, "127.0.0.1");
    const session = await connect(`http://127.0.0.1:${address.port}`);
    let bad = new Headers();
    bad.set(":path", "");
    const refused = session.request(bad);
    try { await refused.responseHeaders(); throw new Error("accepted empty path"); }
    catch (error) { if (!error.message.startsWith("ERR_HTTP2_STREAM_ERROR:")) throw move(error); }

    let headers = new Headers();
    headers.set(":method", "GET");
    headers.set(":path", "/");
    const client = session.request(headers);
    client.setTimeout(5000);
    await client.end();
    const response = await client.responseHeaders();
    const status = response.get(":status");
    if (status === null || status !== "200") throw new Error("response status");

    let body = "";
    let piece = await client.readText();
    while (piece !== null) {
        body += piece;
        piece = await client.readText();
    }
    if (body !== "a�") throw new Error("incomplete utf8 text");
    const after = await client.readText();
    if (after !== null) throw new Error("expected eof");

    await session.close();
    listener.close();
    await server.close();
    stdout().write("http2-tail ok\n");
}
