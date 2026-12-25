import { execFile, execFileSync, spawnSync, ExecFileOptions, ExecFileSyncOptions, SpawnSyncOptions } from "node:child_process";
import { execPath, stdout } from "node:process";

export async function main(): Task<void> {
    let sync = new SpawnSyncOptions();
    sync.maxBuffer = 1;
    const result = spawnSync(execPath(), ["./echo.mjs", "hello"], sync);
    if ((result.errorCode ?? "") !== "ENOBUFS") throw new Error("spawn overflow");
    let options = new ExecFileSyncOptions();
    options.maxBuffer = 1;
    try {
        execFileSync(execPath(), ["./echo.mjs", "hello"], options);
        throw new Error("execFileSync overflow");
    } catch (error) {
        if (!error.message.startsWith("ENOBUFS:")) throw move(error);
    }
    let asynchronous = new ExecFileOptions();
    asynchronous.maxBuffer = 1;
    try {
        await execFile(execPath(), ["./echo.mjs", "hello"], asynchronous);
        throw new Error("execFile overflow");
    } catch (error) {
        if (!error.message.startsWith("ERR_CHILD_PROCESS_STDIO_MAXBUFFER:")) throw move(error);
    }
    stdout().write("overflow\n");
}
