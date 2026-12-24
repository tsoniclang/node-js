import { createServer, Socket, connect } from "node:net";
import { stdout } from "node:process";

async function echo(socket: owned<Socket>): Task<void> {
    const request = await socket.read();
    if (request === null) throw new Error("empty request");
    await socket.end(move(request));
}

function cancel(socket: Socket): void {
    const pending = socket.read();
}

export async function main(): Task<void> {
    const server = createServer();
    const subscribed = server.onConnection(echo);
    const address = await server.listen(0, "127.0.0.1");
    try {
        const client = await connect(address.port, "127.0.0.1");
        try {
            const waiting = client.read();
            const duplicate = client.read();
            client.close();
            try { const a = await move(duplicate); }
            catch (error) {
                if (error.message.startsWith("ERR_STREAM_BUSY")) stdout().write("busy\n");
                else stdout().write(error.message + "\n");
            }
            try { const b = await move(waiting); }
            catch (error) {
                if (error.message.startsWith("ERR_STREAM_PREMATURE_CLOSE")) stdout().write("closed\n");
                else stdout().write(error.message + "\n");
            }
        } finally {
            client.close();
        }
    } finally {
        subscribed.close();
    }
    await server.close();
}
