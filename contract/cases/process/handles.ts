import { stdout, stderr } from "node:process";

export async function main(): Task<void> {
    const output = stdout();
    const stream = output.writable();
    await stream.write("shared\n");
    await stream.end();
    if (!output.writableEnded()) throw new Error("end not shared");
    try { output.write("unexpected"); } catch (error) { stdout().write("ended\n"); }
    const second = stdout();
    const view = second.writable();
    second.close();
    if (!view.isClosed()) throw new Error("closed state");
    try { second.write("unexpected"); } catch (error) { stdout().write("closed\n"); }
    const warning = stderr();
    await warning.end();
    stderr().write("independent diagnostic\n");
    const data: uint8[] = [111, 107, 10];
    await stdout().write(move(data));
}
