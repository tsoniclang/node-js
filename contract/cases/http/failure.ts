import { createServer, get, request, RequestOptions, IncomingMessage, ServerResponse } from "node:http";
import { stdout } from "node:process";

async function closeResponse(input: owned<IncomingMessage>, output: owned<ServerResponse>): Task<void> {
    output.close();
    const late = output.write("late");
    try { await move(late); }
    catch (error) {
        if (error.message.startsWith("ERR_STREAM_PREMATURE_CLOSE:")) stdout().write("closed response\n");
        else throw move(error);
    }
}

export async function main(): Task<void> {
    const server = createServer();
    let rejected: uint32 = 0;
    const listen = server.listen(65536);
    try { await move(listen); }
    catch (error) { if (error.message.startsWith("ERR_SOCKET_BAD_PORT:")) rejected += 1; else throw move(error); }
    const close = server.close();
    try { await move(close); }
    catch (error) { if (error.message.startsWith("ERR_SERVER_NOT_RUNNING:")) rejected += 1; else throw move(error); }
    if (rejected !== 2) throw new Error("expected validation at await");
    const address = await server.listen(0, "127.0.0.1");
    const options = new RequestOptions("127.0.0.1", address.port);
    const client = request(options);
    const pending = client.response();
    client.abort();
    try { await move(pending); throw new Error("aborted response succeeded"); }
    catch (error) {
        if (error.message !== "ECONNRESET: The request was aborted") throw move(error);
        stdout().write("aborted\n");
    }
    client.close();
    const late = client.write("late");
    try { await move(late); }
    catch (error) { if (error.message.startsWith("ECONNRESET:")) rejected += 1; else throw move(error); }
    if (rejected !== 3) throw new Error("closed request write");
    const token = server.onRequest(closeResponse);
    const dropped = get(options);
    try { await dropped.response(); }
    catch (error) { if (!error.message.startsWith("ECONNRESET:")) throw move(error); }
    token.close();
    await server.close();
    const refused = request(options);
    const observed = new Shared<Atomic<boolean>>(new Atomic<boolean>(false));
    const called = copy(observed);
    const listener = refused.onError(move((error: Error): void => { called.value.store(true); }));
    try { await refused.end(); } catch (error) { stdout().write("write failed\n"); }
    try { await refused.response(); } catch (error) {
        if (observed.value.load()) stdout().write("refused\n");
    }
    const received = new Shared<Atomic<boolean>>(new Atomic<boolean>(false));
    const flag = copy(received);
    const ignored = refused.onResponse(move(async (input: owned<IncomingMessage>): Task<void> => {
        flag.value.store(true);
    }));
    ignored.close();
    if (received.value.load() || !ignored.isClosed()) throw new Error("late response");
    listener.close();
}
