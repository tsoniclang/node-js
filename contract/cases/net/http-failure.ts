import { createServer, request, RequestOptions, ClientRequest } from "node:http";
import { stdout } from "node:process";

function cancel(client: ClientRequest): void {
    const pending = client.response();
}

export async function main(): Task<void> {
    const server = createServer();
    const address = await server.listen(0, "127.0.0.1");
    const options = new RequestOptions("127.0.0.1", address.port);
    const client = request(options);
    cancel(client);
    const pending = client.response();
    client.abort();
    try { await move(pending); } catch (error) { stdout().write("aborted\n"); }
    client.close();
    await server.close();
    const refused = request(options);
    const observed = new Shared<Atomic<boolean>>(new Atomic<boolean>(false));
    const called = copy(observed);
    const listener = refused.onError(move((error: Error): void => { called.value.store(true); }));
    try { await refused.end(); } catch (error) { stdout().write("write failed\n"); }
    try { await refused.response(); } catch (error) {
        if (observed.value.load()) stdout().write("refused\n");
    }
    listener.close();
}
