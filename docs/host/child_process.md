## node:child_process

Product tree:

    src/child_process.ts             public node:child_process
    src/child_process/options.ts     internal: option value conversion and fixed-list validation
    src/child_process/streams.ts     internal: wraps child pipes as node:stream Readable/Writable
    src/child_process/events.ts      internal: event listeners to node:events EventSubscription
    src/child_process/native.ts      internal declarations for the native bridge
    src/child_process.mjs            native bridge over bare "child_process" (and "events")
    src/child_process.rules.json     facts for the native declarations
    docs/host/child_process.md

`src/child_process/options.ts`, `streams.ts`, `events.ts` and `native.ts` are listed in `tsonic.json` `internal`. The public wrapper supplies `ExecFileOptions`, `SpawnOptions`, `SpawnSyncOptions`, result classes, `ChildProcess` and functions. `node:stream` supplies `Readable`/`Writable` and `node:events` supplies `EventSubscription` (external lane dependency; no local stream or subscription classes). Task/Promise conversion at the native boundary follows the common JavaScript backend design; no runtime is added here and no native file is assumed to return a `Task` from a `Promise`.

```ts
export class ExecFileOptions {
    constructor();
    cwd: string | null;
    env: Map<string, string> | null;
    timeoutMs: uint32 | null;
    maxBuffer: uint32 | null;
    killSignal: string | null;
    shell: boolean | null;
    windowsHide: boolean | null;
}

export class SpawnOptions {
    constructor();
    cwd: string | null;
    env: Map<string, string> | null;
    stdio: string | null;
    detached: boolean | null;
    shell: boolean | null;
    windowsHide: boolean | null;
    timeoutMs: uint32 | null;
    killSignal: string | null;
}

export class ExecFileSyncOptions {
    constructor();
    cwd: string | null;
    env: Map<string, string> | null;
    timeoutMs: uint32 | null;
    maxBuffer: uint32 | null;
    killSignal: string | null;
    stdio: string | null;
    shell: boolean | null;
    windowsHide: boolean | null;
}

export class SpawnSyncOptions {
    constructor();
    cwd: string | null;
    env: Map<string, string> | null;
    input: uint8[] | null;
    timeoutMs: uint32 | null;
    maxBuffer: uint32 | null;
    killSignal: string | null;
    stdio: string | null;
    shell: boolean | null;
    detached: boolean | null;
    windowsHide: boolean | null;
}

export class ExecResult {
    constructor(stdout: string, stderr: string, exitCode: int32 | null, signal: string | null);
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: int32 | null;
    readonly signal: string | null;
}

export class ExecFileResult {
    constructor(stdout: string, stderr: string, exitCode: int32 | null, signal: string | null);
    readonly stdout: string;
    readonly stderr: string;
    readonly exitCode: int32 | null;
    readonly signal: string | null;
}

export class ExecFileBytesResult {
    constructor(stdout: uint8[], stderr: uint8[], exitCode: int32 | null, signal: string | null);
    readonly stdout: uint8[];
    readonly stderr: uint8[];
    readonly exitCode: int32 | null;
    readonly signal: string | null;
}

export class SpawnSyncResult {
    constructor(pid: int32 | null, status: int32 | null, signal: string | null, stdout: uint8[], stderr: uint8[], errorCode: string | null);
    readonly pid: int32 | null;
    readonly status: int32 | null;
    readonly signal: string | null;
    readonly stdout: uint8[];
    readonly stderr: uint8[];
    readonly errorCode: string | null;
}

export class ChildExit {
    constructor(exitCode: int32 | null, signal: string | null);
    readonly exitCode: int32 | null;
    readonly signal: string | null;
}

export class ChildProcess {
    private constructor();
    stdin(): Writable | null;
    stdout(): Readable | null;
    stderr(): Readable | null;
    pid(): int32 | null;
    killed(): boolean;
    exitCode(): int32 | null;
    signalCode(): string | null;
    wait(): Task<ChildExit>;
    kill(signal: string): boolean;
    ref(): void;
    unref(): void;
    onExit(listener: owned<(code: int32 | null, signal: string | null) => void>): EventSubscription;
    onClose(listener: owned<(code: int32 | null, signal: string | null) => void>): EventSubscription;
    onError(listener: owned<(message: string, code: string) => void>): EventSubscription;
    onSpawn(listener: owned<() => void>): EventSubscription;
}

export function execFile(file: string, args: owned<string[]>, options: ExecFileOptions | null): Task<ExecFileResult>;
export function execFileBytes(file: string, args: owned<string[]>, options: ExecFileOptions | null): Task<ExecFileBytesResult>;
export function execFileSync(file: string, args: Slice<string>, options: ExecFileSyncOptions | null): ExecFileResult;
export function execFileSyncBytes(file: string, args: Slice<string>, options: ExecFileSyncOptions | null): ExecFileBytesResult;
export function exec(command: string, options: ExecFileOptions | null): Task<ExecResult>;
export function execSync(command: string, options: ExecFileSyncOptions | null): ExecResult;
export function spawn(file: string, args: Slice<string>, options: SpawnOptions | null): ChildProcess;
export function spawnSync(file: string, args: Slice<string>, options: SpawnSyncOptions | null): SpawnSyncResult;
```

### JavaScript implementation

The supplied evidence in `.analysis/what-programs-need.md` records child-process event arguments as one `Unknown[]`, and `@types/node` shows `execFile` with callback-only result delivery and option unions (`stdio` arrays, `env`, `shell: boolean | string`). Direct described calls cannot produce typed option objects, typed listeners or a `Task` without `Unknown`/casts. Therefore this module uses one small native file; every export is named and justified:

| Bridge export in `src/child_process.mjs` | Why it is not expressible by the description | Rules facts (`src/child_process.rules.json`) |
| --- | --- | --- |
| `spawnProcess(file, args, options)` | Builds the Node options object from the typed fields, returns an internal child handle; `spawn` returns `ChildProcess`, not `Unknown` | `fails: true`, `reenters: false`, `thread: "program"`, `keeps: false` |
| `execFileNative(file, args, options, done)` | Node `execFile` is callback-only and delivers stdout/stderr/error fields; callback is invoked once later | `fails: true`, `reenters: false`, `thread: "program"`, `calls` later repeated once, `accepts: no` |
| `spawnSyncProcess(file, args, options)` | Constructs options and returns typed status/signal/bytes/error fields without Node result object | `fails: true`, `reenters: false`, `thread: "program"` |
| `execFileSyncProcess(file, args, options)` | Same for the throwing Node sync API; error text/code is returned as text fields | `fails: true`, `reenters: false`, `thread: "program"` |
| `waitChild(handle, done)` | Node has no promise-free wait method; invokes `done` once on exit or start failure | `fails: true`, `reenters: false`, `thread: "program"`, `calls` later once, `accepts: no` |
| `killChild(handle, signal)` | Handle method; fixed signal validation is in the wrapper | `fails: false`, `reenters: false`, `thread: "program"` |
| `onChildExit/onChildClose/onChildError/onChildSpawn(handle, listener)` | Node event argument arrays are `Unknown[]`; bridge extracts typed code/signal/message and returns an unsubscribe closure | `fails: false`, `reenters: false`, `thread: "program"`, `calls` later, `accepts: no` |
| `childStdio(handle, which)` | Returns the selected Node pipe to `src/child_process/streams.ts`; null when the pipe is not a pipe | `fails: false`, `reenters: false`, `thread: "program"` |
| `childPid/killed/exitCode/signalCode(handle)` | Typed reads over the internal handle; no platform child object is public | `fails: false`, `reenters: false`, `thread: "program"` |

No bridge returns a `Promise` to Tsonic. Async completion is delivered through the owned callback and converted to `Task<T>` by the common design.

### Behavior and contract

- `execFile` and `exec` return a `Task` and never throw at the call. A child that starts and exits with a non-zero code completes the task normally with `stdout`, `stderr`, `exitCode` and `signal`. A child that cannot start fails inside the task with the platform code (`ENOENT`, `EACCES`, `ERR_INVALID_ARG_VALUE`). `maxBuffer` exceeded fails with `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`. Both `ExecResult` and `ExecFileResult` include `exitCode` and `signal`; `execSync` returns `ExecResult` with the same fields. `ExecFileBytesResult` is the byte-output form; there is no `encoding` option and text output is always decoded as UTF-8 with replacement characters, as Node's default text mode does.
- `exec` runs the command through the platform shell. `execFile` uses no shell unless `options.shell` is `true`; then the shell receives the command and args as Node does. The shell path is the platform default; no raw shell path text is accepted.
- `execFileSync` and `execSync` return the result for a non-zero exit (`exitCode` set, `signal` null); they fail with the platform code when the process cannot start or `maxBuffer` is exceeded. `spawnSync` returns `SpawnSyncResult` in all cases after validation: a non-zero exit has `status` set and `errorCode: null`; a start failure has `status: null`, `signal: null`, empty arrays and `errorCode` set; maxBuffer failure sets `errorCode` to `ERR_CHILD_PROCESS_STDIO_MAXBUFFER`. `spawnSync` returns owned `uint8[]` output and reads `options.input` synchronously; the input array is not retained after return and no `Slice` is stored in the options class.
- `env` maps text keys to text values; `null` inherits the current process environment. The map is copied at call time. A NUL in a key or value fails with `ERR_INVALID_ARG_VALUE`. `cwd` must be a directory; missing gives `ENOENT`, a file gives `ENOTDIR`.
- `timeoutMs` sends `killSignal` after the given milliseconds; the result reports the signal and partial output. `killSignal` is validated against the fixed list in `docs/host/process.md`; any other text fails with `ERR_INVALID_ARG_VALUE`. `maxBuffer` defaults to Node's value when `null`; values above `2147483647` fail with `ERR_OUT_OF_RANGE`.
- `stdio` is exactly `"pipe"`, `"ignore"` or `"inherit"`; other text fails with `ERR_INVALID_ARG_VALUE`. For `spawn`, a `pipe` is exposed through the shared streams: `stdin()` is `Writable`, `stdout()`/`stderr()` are `Readable`. With `"ignore"` or `"inherit"`, the corresponding method returns `null`; no invalid stream is created and no method fails. Inherited stdio shares the process's own handles and never closes them when a wrapper is closed. All nullable pipe methods are checked by the caller before reading or writing.
- Shared stream contract: `Readable.read(): Task<uint8[] | null>` returns `null` only at EOF; `Writable.write(data: owned<uint8[]>)`, `writeText(data: string)` and `end()` return `Task<void>`; `close(): void` is explicit and `isClosed(): boolean` reports it. Writes after close fail with `ERR_STREAM_DESTROYED`. Closing a wrapper never closes process-wide stdio. `src/child_process/streams.ts` only calls the internal stream-lane adapter for a native stream and does not define another stream class.
- Child processes are created only when `spawn`/`exec*` is called; nothing runs at import. `spawn` creates the child synchronously and returns the handle. Listener methods return `node:events` `EventSubscription`; closing the subscription removes only that listener. Callbacks run on the program thread and are not called after their subscription is closed. `wait()` resolves to `ChildExit` on exit and fails with the platform code if the process cannot start; a non-zero exit is a normal result, not a failure.
- `kill` validates the signal from the fixed list and returns `false` when the process has already exited. `pid()` is `null` before start or after start failure. `exitCode()`/`signalCode()` read the final values after exit and `null` before.
- Paths, arguments, environment and shell choice are text. Bytes are only pipe I/O and raw sync output/input; ownership follows `Slice` for the synchronous `spawn`/`spawnSync`/`execFileSync` arguments and `owned<uint8[]>` for bytes retained by an asynchronous call. Errors are `Error` with the platform or Node code at the start.

### Omissions

- `fork`, `ChildProcess.channel`, `ChildProcess.connected`, `disconnect`, `send`, IPC serialization and `ipc` stdio entries: require a raw channel handle and arbitrary serialized values; worker threads cover portable typed message passing.
- `stdio` array entries, file descriptors, `passFds`, `stdio` stream objects and `windowsVerbatimArguments`: raw descriptors and platform-specific quoting are not in the public form.
- Non-boolean shell strings and `shell` path selection: a boolean shell choice is portable; an arbitrary shell path is platform configuration.
- `abort`/`AbortSignal` options, callback forms of `execFile`/`spawn`, `serialization`, `killSignal` numbers and signals outside the fixed list (`ERR_INVALID_ARG_VALUE`): these are dynamic or platform-specific option shapes.
- Encodings other than UTF-8 text and raw bytes: text functions decode UTF-8; byte forms return `uint8[]`.
- `execFileSync`/`execSync` streaming output and `SpawnSyncResult.output` descriptor array: output is returned as complete owned text or bytes.
- `ChildProcess.stdio` and `spawn`'s returned `ChildProcessWithoutNullStreams`/`ChildProcessByStdio` distinct classes: one `ChildProcess` with nullable pipe accessors covers all stdio modes without Node types.

### Tests

`child-exec-file-text`, `child-exec-file-bytes-output`, `child-exec-file-args-quoting`, `child-exec-file-nonzero-exit-code`, `child-exec-file-nonzero-result`, `child-exec-file-missing-error`, `child-exec-file-cwd-missing`, `child-exec-file-env-map`, `child-exec-file-env-inherit`, `child-exec-file-env-nul-error`, `child-exec-file-timeout-signal`, `child-exec-file-maxbuffer-error`, `child-exec-shell-command`, `child-exec-file-no-shell`, `child-exec-file-sync-text`, `child-exec-file-sync-bytes`, `child-exec-file-sync-nonzero-exit-code`, `child-exec-sync-exit-code`, `child-spawn-pipes-stream-read`, `child-spawn-stdin-write-bytes`, `child-spawn-stdin-write-text`, `child-spawn-stdin-end`, `child-spawn-stderr-read`, `child-spawn-nonzero-wait-exit`, `child-spawn-wait-exit`, `child-spawn-wait-start-error`, `child-spawn-exit-event`, `child-spawn-close-event`, `child-spawn-error-event`, `child-spawn-event-subscription-close`, `child-spawn-kill-signal`, `child-spawn-kill-invalid`, `child-spawn-stdio-ignore-null-pipe`, `child-spawn-stdio-inherit-null-pipe`, `child-spawn-sync-input-bytes`, `child-spawn-sync-status`, `child-spawn-sync-spawn-error`, `child-spawn-sync-maxbuffer-error`, `child-stdio-close-not-process-wide`, `child-no-import-side-effect`.
