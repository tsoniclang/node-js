import { spawn } from "node:child_process";
import { execPath, stdout } from "node:process";
import { bytes as readBytes } from "node:stream/consumers";

function expectBytes(actual: Slice<uint8>, expected: Slice<uint8>, label: string): void {
    if (actual.count !== expected.count) throw new Error(label + " count");
    for (let i: uint32 = 0; i < expected.count; i += 1) {
        if (actual[i] !== expected[i]) throw new Error(label + " byte");
    }
}

export async function main(): Task<void> {
    const helloBytes: uint8[] = [111, 117, 116, 58, 104, 101, 108, 108, 111];
    const badBytes: uint8[] = [111, 117, 116, 58, 98, 97, 100];
    const errBytes: uint8[] = [101, 114, 114];
    {
        const child = spawn(execPath(), ["./echo.mjs", "hello"]);
        const pid = child.pid;
        if (pid === null || pid <= 0) throw new Error("ok pid");
        const input = copy(child.stdin);
        const output = copy(child.stdout);
        const errors = copy(child.stderr);
        if (input === null || output === null || errors === null) throw new Error("ok pipes");
        input.close();
        const data = await readBytes(copy(output));
        const errorData = await readBytes(copy(errors));
        output.close();
        errors.close();
        expectBytes(data, helloBytes, "ok stdout");
        expectBytes(errorData, errBytes, "ok stderr");
        const first = await child.wait();
        if ((first.exitCode ?? -1) !== 0 || first.signal !== null) throw new Error("ok wait");
        const second = await child.wait();
        if ((second.exitCode ?? -1) !== 0 || second.signal !== null) throw new Error("ok repeat wait");
        if ((child.exitCode() ?? -1) !== 0 || child.signalCode() !== null || child.killed()) throw new Error("ok state");
        stdout().write("spawn ok\n");
    }
    {
        const child = spawn(execPath(), ["./echo.mjs", "bad"]);
        const pid = child.pid;
        if (pid === null || pid <= 0) throw new Error("bad pid");
        const input = copy(child.stdin);
        const output = copy(child.stdout);
        const errors = copy(child.stderr);
        if (input === null || output === null || errors === null) throw new Error("bad pipes");
        input.close();
        const data = await readBytes(copy(output));
        const errorData = await readBytes(copy(errors));
        output.close();
        errors.close();
        expectBytes(data, badBytes, "bad stdout");
        expectBytes(errorData, errBytes, "bad stderr");
        const first = await child.wait();
        if ((first.exitCode ?? -1) !== 7 || first.signal !== null) throw new Error("bad wait");
        const second = await child.wait();
        if ((second.exitCode ?? -1) !== 7 || second.signal !== null) throw new Error("bad repeat wait");
        if ((child.exitCode() ?? -1) !== 7 || child.signalCode() !== null || child.killed()) throw new Error("bad state");
        stdout().write("spawn bad\n");
    }
    {
        const child = spawn(execPath(), ["-e", "setInterval(() => {}, 1000)"]);
        if (!child.kill("SIGTERM") || !child.killed()) throw new Error("failed to stop child");
        const result = await child.wait();
        if ((result.signal ?? "") !== "SIGTERM" || result.exitCode !== null) throw new Error("child exit signal");
        if (child.kill("SIGTERM")) throw new Error("signalled exited child");
    }
}
