import { createServer, connect, ServerHttp2Stream, ServerOptions, ClientSessionOptions, Settings } from "node:http2";
import { Headers } from "node:http";
import { stdout } from "node:process";

async function fail(stream: owned<ServerHttp2Stream>, headers: owned<Headers>): Task<void> {
    throw new Error("handler failed");
}

async function succeed(stream: owned<ServerHttp2Stream>, headers: owned<Headers>): Task<void> {
    let response = new Headers();
    response.set(":status", "204");
    stream.respond(response, true);
}

export async function main(): Task<void> {
    let settings = new Settings();
    settings.maxFrameSize = 12;
    let config = new ServerOptions();
    config.settings = move(settings);
    try {
        const bad = createServer(config);
    } catch (error) {
        if (error.message.startsWith("ERR_HTTP2_INVALID_SETTING_VALUE")) stdout().write("settings\n");
    }
    const server = createServer();
    let clientSettings = new Settings();
    clientSettings.maxFrameSize = 12;
    let clientOptions = new ClientSessionOptions();
    clientOptions.settings = move(clientSettings);
    let rejected: uint32 = 0;
    const listen = server.listen(65536);
    try { await move(listen); }
    catch (error) { if (error.message.startsWith("ERR_SOCKET_BAD_PORT:")) rejected += 1; else throw move(error); }
    const open = connect("http://127.0.0.1:1", clientOptions);
    try { await move(open); }
    catch (error) { if (error.message.startsWith("ERR_HTTP2_INVALID_SETTING_VALUE:")) rejected += 1; else throw move(error); }
    if (rejected !== 2) throw new Error("expected validation at await");
    const errors = new Shared<Atomic<uint32>>(new Atomic<uint32>(0));
    const target = copy(errors);
    const monitor = server.onError(move((error: Error): void => {
        if (error.message === "handler failed") target.value.store(target.value.load() + 1);
    }));
    const listener = server.onStream(fail);
    const address = await server.listen(0, "127.0.0.1");
    const authority = `http://127.0.0.1:${address.port}`;
    const session = await connect(authority);
    let headers = new Headers();
    headers.set(":method", "GET");
    const first = session.request(headers);
    try {
        const result = await first.responseHeaders();
    } catch {
        stdout().write("closed\n");
    }
    listener.close();
    const good = server.onStream(succeed);
    const next = session.request(headers);
    const response = await next.responseHeaders();
    const status = response.get(":status");
    if (status === null || status !== "204" || errors.value.load() !== 1) throw new Error("not recovered");
    const end = await next.read();
    if (end !== null) throw new Error("nonempty");
    await session.close();
    good.close();
    monitor.close();
    await server.close();
    try {
        const refused = await connect(authority);
        refused.destroy();
    } catch (error) {
        if (error.message.startsWith("ECONNREFUSED")) stdout().write("refused\n");
    }
}
