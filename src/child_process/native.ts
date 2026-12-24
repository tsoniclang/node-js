import type { EnvironmentEntry } from "../internal/environment";
import type { ChildProcess as NodeChildProcess } from "child_process";
import type { NativeStream } from "../internal/stream";

export declare class ChildCompletion implements ImplicitlyCopyable {
}

export type ChildProcessHandle = {
    child: NodeChildProcess,
    completion: ChildCompletion,
    stdin: NativeStream | null,
    stdout: NativeStream | null,
    stderr: NativeStream | null,
    pid: int32 | null
};

export type NativeOptions = {
    cwd: string | null,
    env: EnvironmentEntry[] | null,
    stdin: string | null,
    stdout: string | null,
    stderr: string | null,
    detached: boolean | null,
    shell: boolean | string | null,
    timeout: uint32 | null,
    maxBuffer: uint32 | null,
    killSignal: string | null,
    windowsHide: boolean | null,
    windowsVerbatimArguments: boolean | null
};

export type NativeExecFileOutcome = {
    exitCode: int32 | null,
    signal: string | null,
    stdout: uint8[],
    stderr: uint8[]
};

export type NativeWaitOutcome = {
    exitCode: int32 | null,
    signal: string | null
};

export type NativeSpawnSyncOutcome = {
    pid: int32 | null,
    status: int32 | null,
    signal: string | null,
    stdout: uint8[],
    stderr: uint8[],
    errorCode: string | null
};
