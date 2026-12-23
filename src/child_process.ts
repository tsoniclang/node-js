import { spawnSync as nodeSpawnSync } from "child_process";
import { SpawnSyncOptionsWithStringEncoding as NodeSpawnSyncOptionsWithStringEncoding } from "child_process";

export class SpawnSyncReturns {
    readonly status: int32 | null;
    readonly stdout: string;
    readonly stderr: string;

    constructor(status: int32 | null, stdout: string, stderr: string) {
        this.status = status;
        this.stdout = stdout;
        this.stderr = stderr;
    }
}

export function spawnSync(command: string, args: string[]): SpawnSyncReturns {
    const options = new NodeSpawnSyncOptionsWithStringEncoding();
    options.encoding = "utf8";
    const result = nodeSpawnSync(command, args, options);
    const failure = result.error();
    if (failure !== null) {
        const text = failure.message;
        if (text.endsWith(" ENOENT")) {
            throw new Error("ENOENT: " + text);
        }
        if (text.endsWith(" EACCES")) {
            throw new Error("EACCES: " + text);
        }
        throw new Error(text);
    }
    let status: int32 | null = null;
    const raw = result.status();
    if (raw !== null) {
        status = int32(raw);
    }
    return new SpawnSyncReturns(status, result.stdout(), result.stderr());
}
