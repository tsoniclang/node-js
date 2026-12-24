import { connect, createServer, ServerOptions, ConnectOptions } from "node:tls";
import { stdout } from "node:process";
import { readFileSync } from "node:fs";

export async function main(): Task<void> {
    const cert = readFileSync("loopback.crt", "utf8");
    const key = readFileSync("loopback.key", "utf8");
    const server = createServer(new ServerOptions(key, cert));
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
