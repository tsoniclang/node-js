import { execFile, spawn, SpawnOptions, spawnSync, ExecFileOptions, SpawnSyncOptions } from "node:child_process";
import { stdout } from "node:process";

function fullPipes(): void {
    let options = new SpawnSyncOptions();
    let input: uint8[] = [];
    for (let i: uint32 = 0; i < 262144; i += 1) input.add(65);
    options.input = move(input);
    const command = "head -c 131072 /dev/zero >&2; head -c 131072 /dev/zero; /bin/cat";
    const answer = spawnSync("/bin/sh", ["-c", command], options);
    if ((answer.status ?? -1) !== 0 || answer.errorCode !== null) throw new Error("pipe status");
    if (answer.stdout.count !== 393216 || answer.stderr.count !== 131072) throw new Error("pipe counts");
    if (answer.stdout[131071] !== 0 || answer.stdout[131072] !== 65 || answer.stdout[393215] !== 65) {
        throw new Error("pipe order");
    }
}

export async function main(): Task<void> {
    fullPipes();
    let limited = new SpawnOptions();
    limited.timeout = 150;
    const writer = spawn("/usr/bin/dd", ["if=/dev/zero", "bs=4096", "count=256", "status=none"], limited);
    const stopped = await writer.wait();
    if (!writer.killed() || (stopped.signal ?? "") !== "SIGTERM") {
        throw new Error("blocked writer timeout: " + (stopped.signal ?? "no signal"));
    }
    const direct = await execFile("/usr/bin/printf", ["%s", "a b;*"]);
    if (direct.stdout !== "a b;*") throw new Error("argument boundaries");
    let settings = new ExecFileOptions();
    let entries = new Map<string, string>();
    entries.set("PATH", "/usr/bin");
    entries.set("CHECK", "value");
    settings.env = move(entries);
    settings.cwd = "/tmp";
    const answer = await execFile("sh", ["-c", "printf '%s/%s' \"$PWD\" \"$CHECK\""], settings);
    if (answer.stdout !== "/tmp/value") throw new Error("PATH or cwd");
    settings.maxBuffer = 3;
    try {
        await execFile("/bin/sh", ["-c", "printf failure >&2"], settings);
        throw new Error("missing stderr overflow");
    } catch (error) {
        if (!error.message.startsWith("ERR_CHILD_PROCESS_STDIO_MAXBUFFER:")) throw move(error);
    }
    stdout().write("child pipes passed\n");
}
