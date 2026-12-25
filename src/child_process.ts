import type { ChildProcess as NodeChildProcess } from "child_process";
import { EventSubscription } from "./events";
import type { Readable } from "./stream/readable";
import type { Writable } from "./stream/writable";
import { StringDecoder } from "./string_decoder";
import { readableFromNative, writableFromNative } from "./stream/platform";
import {
    ExecFileOptions,
    SpawnOptions,
    ExecFileSyncOptions,
    SpawnSyncOptions,
    buildExecFileOptions,
    buildExecFileSyncOptions,
    buildSpawnOptions,
    buildSpawnSyncOptions
} from "./child_process/options";
import type {
    NativeOptions,
    NativeExecFileOutcome,
    NativeWaitOutcome,
    NativeSpawnSyncOutcome,
    ChildCompletion,
    ChildProcessHandle
} from "./child_process/native";
import { toInt32Value } from "./process/values";
import { validateSignal } from "./process/events";

export {
    ExecFileOptions,
    SpawnOptions,
    ExecFileSyncOptions,
    SpawnSyncOptions
} from "./child_process/options";

declare function spawnProcess(file: string, args: Slice<string>, options: NativeOptions): ChildProcessHandle;
declare function execFileNative(
    file: string,
    args: owned<string[]>,
    options: NativeOptions
): Task<NativeExecFileOutcome>;
declare function spawnSyncProcess(
    file: string,
    args: Slice<string>,
    options: NativeOptions,
    input: uint8[] | null
): NativeSpawnSyncOutcome;
declare function waitChild(completion: ChildCompletion): Task<NativeWaitOutcome>;
declare function killChild(handle: NodeChildProcess, signal: string): boolean;
declare function onChildExit(
    handle: NodeChildProcess,
    listener: owned<(code: int32 | null, signal: string | null) => void>
): origins<() => void, listener>;
declare function onChildClose(
    handle: NodeChildProcess,
    listener: owned<(code: int32 | null, signal: string | null) => void>
): origins<() => void, listener>;
declare function onChildError(
    handle: NodeChildProcess,
    listener: owned<(error: Error) => void>
): origins<() => void, listener>;
declare function onChildSpawn(
    handle: NodeChildProcess,
    listener: owned<() => void>
): origins<() => void, listener>;
export class ExecResult {
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: int32 | null;
    readonly signal: string | null;

    constructor(stdout: string, stderr: string, exitCode: int32 | null, signal: string | null) {
        this.stdout = stdout;
        this.stderr = stderr;
        this.exitCode = exitCode;
        this.signal = signal;
    }
}

export class ExecFileBytesResult {
    readonly stdout: uint8[];
    readonly stderr: uint8[];
    readonly exitCode: int32 | null;
    readonly signal: string | null;

    constructor(stdout: owned<uint8[]>, stderr: owned<uint8[]>, exitCode: int32 | null, signal: string | null) {
        this.stdout = move(stdout);
        this.stderr = move(stderr);
        this.exitCode = exitCode;
        this.signal = signal;
    }
}

export class SpawnSyncResult {
    readonly pid: int32 | null;
    readonly status: int32 | null;
    readonly signal: string | null;
    readonly stdout: uint8[];
    readonly stderr: uint8[];
    readonly errorCode: string | null;

    constructor(
        pid: int32 | null,
        status: int32 | null,
        signal: string | null,
        stdout: owned<uint8[]>,
        stderr: owned<uint8[]>,
        errorCode: string | null
    ) {
        this.pid = pid;
        this.status = status;
        this.signal = signal;
        this.stdout = move(stdout);
        this.stderr = move(stderr);
        this.errorCode = errorCode;
    }
}

export class ChildExit {
    readonly exitCode: int32 | null;
    readonly signal: string | null;

    constructor(exitCode: int32 | null, signal: string | null) {
        this.exitCode = exitCode;
        this.signal = signal;
    }
}

export class ChildProcess {
    private readonly handle: NodeChildProcess;
    private readonly completion: ChildCompletion;
    readonly stdin: Writable | null;
    readonly stdout: Readable | null;
    readonly stderr: Readable | null;
    readonly pid: int32 | null;

    constructor(handle: owned<ChildProcessHandle>) {
        const { child, completion, stdin, stdout, stderr, pid } = move(handle);
        this.handle = move(child);
        this.completion = move(completion);
        this.stdin = stdin === null ? null : writableFromNative(stdin);
        this.stdout = stdout === null ? null : readableFromNative(stdout);
        this.stderr = stderr === null ? null : readableFromNative(stderr);
        this.pid = pid;
    }

    killed(): boolean {
        return this.handle.killed();
    }

    exitCode(): int32 | null {
        const value = this.handle.exitCode();
        if (value === null) return null;
        return toInt32Value(value, "ERR_OUT_OF_RANGE: The exit code must fit in int32");
    }

    signalCode(): string | null {
        return this.handle.signalCode();
    }

    kill(signal: string): boolean {
        validateSignal(signal, true);
        return killChild(this.handle, signal);
    }

    ref(): void {
        this.handle.ref();
    }

    unref(): void {
        this.handle.unref();
    }

    async wait(): Task<ChildExit> {
        const outcome = await waitChild(this.completion);
        const { exitCode, signal } = move(outcome);
        return new ChildExit(exitCode, signal);
    }

    onExit(
        listener: owned<(code: int32 | null, signal: string | null) => void>
    ): origins<EventSubscription, listener> {
        const remove = onChildExit(this.handle, move(listener));
        return new EventSubscription(move(remove));
    }

    onClose(
        listener: owned<(code: int32 | null, signal: string | null) => void>
    ): origins<EventSubscription, listener> {
        const remove = onChildClose(this.handle, move(listener));
        return new EventSubscription(move(remove));
    }

    onError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener> {
        const remove = onChildError(this.handle, move(listener));
        return new EventSubscription(move(remove));
    }

    onSpawn(listener: owned<() => void>): origins<EventSubscription, listener> {
        const remove = onChildSpawn(this.handle, move(listener));
        return new EventSubscription(move(remove));
    }
}

function noArgs(): string[] {
    let args: string[] = [];
    return move(args);
}

function decodeUtf8(data: Slice<uint8>): string {
    let decoder = new StringDecoder();
    return decoder.end(data);
}

function execTextResult(bytes: ExecFileBytesResult): ExecResult {
    const stdout = decodeUtf8(bytes.stdout);
    const stderr = decodeUtf8(bytes.stderr);
    return new ExecResult(move(stdout), move(stderr), bytes.exitCode, bytes.signal);
}

async function runExecFileBytesNative(
    file: string,
    args: owned<string[]>,
    options: owned<NativeOptions>
): Task<ExecFileBytesResult> {
    const outcome = await execFileNative(file, move(args), options);
    const { exitCode, signal, stdout, stderr } = move(outcome);
    return new ExecFileBytesResult(move(stdout), move(stderr), exitCode, signal);
}

async function runExecFileBytes(
    file: string,
    args: owned<string[]>,
    options: ExecFileOptions
): Task<ExecFileBytesResult> {
    const native = buildExecFileOptions(options, false);
    return await runExecFileBytesNative(file, move(args), move(native));
}

async function runExecFileText(
    file: string,
    args: owned<string[]>,
    options: ExecFileOptions
): Task<ExecResult> {
    const native = buildExecFileOptions(options, false);
    const bytes = await runExecFileBytesNative(file, move(args), move(native));
    return execTextResult(bytes);
}

async function runExecCommand(command: string, options: ExecFileOptions): Task<ExecResult> {
    const native = buildExecFileOptions(options, true);
    const bytes = await runExecFileBytesNative(command, noArgs(), move(native));
    return execTextResult(bytes);
}

function runExecFileSyncBytes(
    file: string,
    args: Slice<string>,
    options: ExecFileSyncOptions,
    command: boolean
): ExecFileBytesResult {
    const native = buildExecFileSyncOptions(options, command);
    const outcome = spawnSyncProcess(file, args, native, null);
    const { pid, status, signal, stdout, stderr, errorCode } = move(outcome);
    if (errorCode !== null) throw new Error(errorCode + ": Child process failed");
    return new ExecFileBytesResult(move(stdout), move(stderr), status, signal);
}

function spawnChild(file: string, args: Slice<string>, options: SpawnOptions): ChildProcess {
    const nativeOptions = buildSpawnOptions(options);
    const native = spawnProcess(file, args, move(nativeOptions));
    return new ChildProcess(move(native));
}

function spawnSyncChild(
    file: string,
    args: Slice<string>,
    options: SpawnSyncOptions
): SpawnSyncResult {
    const native = buildSpawnSyncOptions(options);
    const outcome = spawnSyncProcess(file, args, native, options.input);
    const { pid, status, signal, stdout, stderr, errorCode } = move(outcome);
    return new SpawnSyncResult(pid, status, signal, move(stdout), move(stderr), errorCode);
}

export function execFile(file: string): Task<ExecResult> {
    return runExecFileText(file, noArgs(), new ExecFileOptions());
}

export function execFile(file: string, options: ExecFileOptions): Task<ExecResult> {
    return runExecFileText(file, noArgs(), options);
}

export function execFile(file: string, args: owned<string[]>): Task<ExecResult> {
    return runExecFileText(file, move(args), new ExecFileOptions());
}

export function execFile(file: string, args: owned<string[]>, options: ExecFileOptions): Task<ExecResult> {
    return runExecFileText(file, move(args), options);
}

export function execFileBytes(file: string): Task<ExecFileBytesResult> {
    return runExecFileBytes(file, noArgs(), new ExecFileOptions());
}

export function execFileBytes(file: string, options: ExecFileOptions): Task<ExecFileBytesResult> {
    return runExecFileBytes(file, noArgs(), options);
}

export function execFileBytes(file: string, args: owned<string[]>): Task<ExecFileBytesResult> {
    return runExecFileBytes(file, move(args), new ExecFileOptions());
}

export function execFileBytes(
    file: string,
    args: owned<string[]>,
    options: ExecFileOptions
): Task<ExecFileBytesResult> {
    return runExecFileBytes(file, move(args), options);
}

export function execFileSync(file: string): ExecResult {
    return execTextResult(runExecFileSyncBytes(file, noArgs(), new ExecFileSyncOptions(), false));
}

export function execFileSync(file: string, options: ExecFileSyncOptions): ExecResult {
    return execTextResult(runExecFileSyncBytes(file, noArgs(), options, false));
}

export function execFileSync(file: string, args: Slice<string>): ExecResult {
    return execTextResult(runExecFileSyncBytes(file, args, new ExecFileSyncOptions(), false));
}

export function execFileSync(file: string, args: Slice<string>, options: ExecFileSyncOptions): ExecResult {
    return execTextResult(runExecFileSyncBytes(file, args, options, false));
}

export function execFileSyncBytes(file: string): ExecFileBytesResult {
    return runExecFileSyncBytes(file, noArgs(), new ExecFileSyncOptions(), false);
}

export function execFileSyncBytes(file: string, options: ExecFileSyncOptions): ExecFileBytesResult {
    return runExecFileSyncBytes(file, noArgs(), options, false);
}

export function execFileSyncBytes(file: string, args: Slice<string>): ExecFileBytesResult {
    return runExecFileSyncBytes(file, args, new ExecFileSyncOptions(), false);
}

export function execFileSyncBytes(
    file: string,
    args: Slice<string>,
    options: ExecFileSyncOptions
): ExecFileBytesResult {
    return runExecFileSyncBytes(file, args, options, false);
}

export function exec(command: string): Task<ExecResult> {
    return runExecCommand(command, new ExecFileOptions());
}

export function exec(command: string, options: ExecFileOptions): Task<ExecResult> {
    return runExecCommand(command, options);
}

export function execSync(command: string): ExecResult {
    return execTextResult(runExecFileSyncBytes(command, noArgs(), new ExecFileSyncOptions(), true));
}

export function execSync(command: string, options: ExecFileSyncOptions): ExecResult {
    return execTextResult(runExecFileSyncBytes(command, noArgs(), options, true));
}

export function spawn(file: string): ChildProcess {
    return spawn(file, new SpawnOptions());
}

export function spawn(file: string, options: SpawnOptions): ChildProcess {
    return spawnChild(file, noArgs(), options);
}

export function spawn(file: string, args: Slice<string>): ChildProcess {
    return spawnChild(file, args, new SpawnOptions());
}

export function spawn(file: string, args: Slice<string>, options: SpawnOptions): ChildProcess {
    return spawnChild(file, args, options);
}

export function spawnSync(file: string): SpawnSyncResult {
    return spawnSync(file, new SpawnSyncOptions());
}

export function spawnSync(file: string, options: SpawnSyncOptions): SpawnSyncResult {
    return spawnSyncChild(file, noArgs(), options);
}

export function spawnSync(file: string, args: Slice<string>): SpawnSyncResult {
    return spawnSyncChild(file, args, new SpawnSyncOptions());
}

export function spawnSync(file: string, args: Slice<string>, options: SpawnSyncOptions): SpawnSyncResult {
    return spawnSyncChild(file, args, options);
}
