import { createSocket } from "node:dgram";
import { stdout } from "node:process";

export async function main(): Task<void> {
    const socket = createSocket("udp4");
    await socket.bind(0, "127.0.0.1");
    try { await socket.bind(0); } catch (error) { stdout().write("bound\n"); }
    try { await socket.sendText("no peer"); } catch (error) { stdout().write("peer\n"); }
    if (socket.getRecvBufferSize() === 0 || socket.getSendBufferSize() === 0) throw new Error("size");
    const token = socket.onClose((): void => { stdout().write("unsubscribed\n"); });
    token.close();
    const notify = socket.onClose((): void => { stdout().write("closed\n"); });
    await socket.close();
    if (!token.isClosed()) throw new Error("subscription");
    notify.close();
    try { await socket.close(); } catch (error) { stdout().write("twice\n"); }
    try { await socket.sendText("no", 1); } catch (error) { stdout().write("send\n"); }
}
