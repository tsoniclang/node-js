import { environmentSnapshot } from "../internal/environment";
import { validateSignal } from "../process/events";
import type { NativeOptions } from "./native";

export class ExecFileOptions {
    cwd: string | null;
    env: Map<string, string> | null;
    timeout: uint32 | null;
    maxBuffer: uint32 | null;
    killSignal: string | null;
    shell: boolean | string | null;
    windowsHide: boolean | null;
    windowsVerbatimArguments: boolean | null;

    constructor() {
        this.cwd = null;
        this.env = null;
        this.timeout = null;
        this.maxBuffer = null;
        this.killSignal = null;
        this.shell = null;
        this.windowsHide = null;
        this.windowsVerbatimArguments = null;
    }
}

export class SpawnOptions {
    cwd: string | null;
    env: Map<string, string> | null;
    stdin: string | null;
    stdout: string | null;
    stderr: string | null;
    detached: boolean | null;
    shell: boolean | string | null;
    windowsHide: boolean | null;
    windowsVerbatimArguments: boolean | null;
    timeout: uint32 | null;
    killSignal: string | null;

    constructor() {
        this.cwd = null;
        this.env = null;
        this.stdin = null;
        this.stdout = null;
        this.stderr = null;
        this.detached = null;
        this.shell = null;
        this.windowsHide = null;
        this.windowsVerbatimArguments = null;
        this.timeout = null;
        this.killSignal = null;
    }
}

export class ExecFileSyncOptions {
    cwd: string | null;
    env: Map<string, string> | null;
    timeout: uint32 | null;
    maxBuffer: uint32 | null;
    killSignal: string | null;
    shell: boolean | string | null;
    windowsHide: boolean | null;
    windowsVerbatimArguments: boolean | null;

    constructor() {
        this.cwd = null;
        this.env = null;
        this.timeout = null;
        this.maxBuffer = null;
        this.killSignal = null;
        this.shell = null;
        this.windowsHide = null;
        this.windowsVerbatimArguments = null;
    }
}

export class SpawnSyncOptions {
    cwd: string | null;
    env: Map<string, string> | null;
    input: uint8[] | null;
    stdin: string | null;
    stdout: string | null;
    stderr: string | null;
    timeout: uint32 | null;
    maxBuffer: uint32 | null;
    killSignal: string | null;
    shell: boolean | string | null;
    detached: boolean | null;
    windowsHide: boolean | null;
    windowsVerbatimArguments: boolean | null;

    constructor() {
        this.cwd = null;
        this.env = null;
        this.input = null;
        this.stdin = null;
        this.stdout = null;
        this.stderr = null;
        this.timeout = null;
        this.maxBuffer = null;
        this.killSignal = null;
        this.shell = null;
        this.detached = null;
        this.windowsHide = null;
        this.windowsVerbatimArguments = null;
    }
}

function shellValue(shell: boolean | string | null, command: boolean): boolean | string | null {
    if (is<string>(shell)) {
        if (shell.isEmpty) throw new Error("ERR_INVALID_ARG_VALUE: The shell must not be empty");
        return shell;
    }
    if (command) return true;
    return shell;
}

function streamChoice(choice: string | null): string {
    if (choice === null) {
        return "pipe";
    }
    if (choice === "pipe" || choice === "ignore" || choice === "inherit") {
        return copy(choice);
    }
    throw new Error("ERR_INVALID_ARG_VALUE: The stdio choice must be pipe, ignore or inherit");
}

function buildNative(
    cwd: string | null,
    env: Map<string, string> | null,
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
): NativeOptions {
    if (killSignal !== null) {
        validateSignal(killSignal);
    }
    return {
        cwd: cwd,
        env: environmentSnapshot(env),
        stdin: stdin,
        stdout: stdout,
        stderr: stderr,
        detached: detached,
        shell: shell,
        timeout: timeout,
        maxBuffer: maxBuffer,
        killSignal: killSignal,
        windowsHide: windowsHide,
        windowsVerbatimArguments: windowsVerbatimArguments
    };
}

export function buildExecFileOptions(options: ExecFileOptions, command: boolean): NativeOptions {
    return buildNative(
        options.cwd, options.env, null, null, null, null, shellValue(options.shell, command),
        options.timeout, options.maxBuffer, options.killSignal, options.windowsHide, options.windowsVerbatimArguments
    );
}

export function buildExecFileSyncOptions(options: ExecFileSyncOptions, command: boolean): NativeOptions {
    return buildNative(
        options.cwd, options.env, null, null, null, null, shellValue(options.shell, command),
        options.timeout, options.maxBuffer, options.killSignal, options.windowsHide, options.windowsVerbatimArguments
    );
}

export function buildSpawnOptions(options: SpawnOptions): NativeOptions {
    const shell = shellValue(options.shell, false);
    return buildNative(
        options.cwd,
        options.env,
        streamChoice(options.stdin),
        streamChoice(options.stdout),
        streamChoice(options.stderr),
        options.detached,
        shell,
        options.timeout,
        null,
        options.killSignal,
        options.windowsHide,
        options.windowsVerbatimArguments
    );
}

export function buildSpawnSyncOptions(options: SpawnSyncOptions): NativeOptions {
    const shell = shellValue(options.shell, false);
    return buildNative(
        options.cwd,
        options.env,
        streamChoice(options.stdin),
        streamChoice(options.stdout),
        streamChoice(options.stderr),
        options.detached,
        shell,
        options.timeout,
        options.maxBuffer,
        options.killSignal,
        options.windowsHide,
        options.windowsVerbatimArguments
    );
}
