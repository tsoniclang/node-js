import { connect, createServer, ServerOptions, ConnectOptions } from "node:tls";
import { stdout } from "node:process";
import { readFileSync } from "node:fs";

export async function main(): Task<void> {
    const cert = readFileSync("loopback.crt", "utf8");
    const key = readFileSync("loopback.key", "utf8");
    const server = createServer(new ServerOptions(key, cert));
    let invalid = new ConnectOptions("127.0.0.1", 1);
    invalid.port = 65536;
    let rejected: uint32 = 0;
    const listen = server.listen(65536);
    try { await move(listen); }
    catch (error) { if (error.message.startsWith("ERR_SOCKET_BAD_PORT:")) rejected += 1; else throw move(error); }
    const open = connect(65536, "127.0.0.1");
    try { await move(open); }
    catch (error) { if (error.message.startsWith("ERR_SOCKET_BAD_PORT:")) rejected += 1; else throw move(error); }
    const configured = connect(invalid);
    try { await move(configured); }
    catch (error) { if (error.message.startsWith("ERR_SOCKET_BAD_PORT:")) rejected += 1; else throw move(error); }
    if (rejected !== 3) throw new Error("expected validation at await");
    const replacement = new ServerOptions(key, cert);
    server.setSecureContext(replacement);
    const addr = await server.listen(0, "127.0.0.1");
    let options = new ConnectOptions("127.0.0.1", addr.port);
    options.servername = "localhost";
    try {
        const unexpected = await connect(options);
        unexpected.close();
    } catch (error) {
        stdout().write("untrusted\n");
    }
    options.ca = cert;
    options.servername = "wrong.example";
    try {
        const unexpected = await connect(options);
        unexpected.close();
    } catch (error) {
        if (error.message.startsWith("ERR_TLS_CERT_ALTNAME_INVALID")) stdout().write("name\n");
    }
    await server.close();
}
