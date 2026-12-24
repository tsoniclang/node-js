## node:process

Product tree:

    src/process.ts               public node:process
    src/process/streams.ts       internal: shared stream wrappers for process stdio
    src/process/events.ts        internal: typed process listeners and EventSubscription wiring
    src/process/native.ts        internal declarations for the existing native bridge
    src/process.mjs              existing native bridge: environment reads and stdio writes; additions below
    src/process.rules.json       facts for every native declaration
    docs/host/process.md

`src/process/streams.ts`, `events.ts` and `native.ts` are listed in `tsonic.json` `internal`. `node:stream` supplies `Readable`/`Writable` and `node:events` supplies `EventSubscription` (external lane dependency; no local stream or subscription classes). Task/Promise conversion at the native boundary follows the common JavaScript backend design; no runtime is added here and native waits return Promises. Existing exports keep their names and signatures.

```ts
export class WriteStream implements WritableSink, StreamCompletion {
    constructor(error: boolean);
    write(text: string): void;
    write(data: owned<uint8[]>): Task<void>;
    end(): Task<void>;
    close(): void;
    isClosed(): boolean;
    destroyed(): boolean;
    writableEnded(): boolean;
    writable(): Writable;
    onError(listener: owned<(error: Error) => void>): EventSubscription;
    onDrain(listener: owned<() => void>): EventSubscription;
    finished(): Task<void>;
}

export class MemoryUsage {
    constructor(rss: int64, heapTotal: int64, heapUsed: int64, external: int64, arrayBuffers: int64);
    readonly rss: int64;
    readonly heapTotal: int64;
    readonly heapUsed: int64;
    readonly external: int64;
    readonly arrayBuffers: int64;
}

export class CpuUsage {
    constructor(user: int64, system: int64);
    readonly user: int64;
    readonly system: int64;
}

export class ProcessEnv {
    constructor(handle: owned<ProcessEnvHandle>);
    get(name: string): string | null;
    has(name: string): boolean;
    set(name: string, value: string): void;
    unset(name: string): void;
    names(): string[];
}

export function argv(): string[];
export function execArgv(): string[];
export function execPath(): string;
export function cwd(): string;
export function chdir(directory: string): void;
export function env(name: string): string | null;
export function environment(): ProcessEnv;
export function exit(code: int32): never;
export function exitCode(): int32 | null;
export function setExitCode(code: int32 | null): void;
export function pid(): int32;
export function ppid(): int32;
export function platform(): string;
export function arch(): string;
export function version(): string;
export function versions(): Map<string, string>;
export function release(): string;
export function title(): string;
export function setTitle(title: string): void;
export function uptime(): float64;
export function hrtime(): int64;
export function memoryUsage(): MemoryUsage;
export function cpuUsage(): CpuUsage;
export function cpuUsage(previous: CpuUsage): CpuUsage;
export function stdout(): WriteStream;
export function stderr(): WriteStream;
export function stdin(): Readable;
export function kill(pid: int32, signal: string): boolean;
export function onExit(listener: owned<(code: int32) => void>): EventSubscription;
export function onBeforeExit(listener: owned<(code: int32) => void>): EventSubscription;
export function onUncaughtException(listener: owned<(message: string, code: string) => void>): EventSubscription;
export function onUnhandledRejection(listener: owned<(message: string) => void>): EventSubscription;
export function onSignal(signal: string, listener: owned<() => void>): EventSubscription;
export function umask(): uint32;
export function umask(mask: uint32): uint32;
```

### JavaScript implementation

`src/process.mjs` keeps the three existing exports and adds only the names below. Each is justified because the operation is a live process environment map keyed by arbitrary text or a typed subscription over Node event argument arrays that the reader exposes as `Unknown[]`:

| Native export | Why it is not expressible by the description | Rules facts |
| --- | --- | --- |
| `readEnvironment(name)` (existing) | Reads a live arbitrary-key environment entry without exposing the environment object | `fails: false`, `reenters: false`, `thread: "program"` |
| `writeOut(text)` / `writeError(text)` (existing) | Synchronous text to process stdout/stderr; preserves `WriteStream.write(text): void` | `fails: true`, `reenters: false`, `thread: "program"` |
| `environmentNames()` | Returns a copied key list; the environment object is not in the public form | `fails: false`, `reenters: false`, `thread: "program"` |
| `setEnvironment(name, value)` / `removeEnvironment(name)` | Assigns/deletes arbitrary text keys in the live environment; descriptions have no dynamic keyed mutation form | `fails: true`, `reenters: false`, `thread: "program"`, `writes` contents on success |
| `writeOutBytes(data, done)` / `writeErrorBytes(data, done)` | Copies the byte input into a fresh platform buffer, writes to the process stream and invokes `done` once when flushed; no Promise is returned | `fails: true`, `reenters: false`, `thread: "program"`, `calls` later once, `accepts: no` |
| `onExitNative` / `onBeforeExitNative` / `onUncaughtNative` / `onUnhandledNative` / `onSignalNative(signal, listener)` | Node event argument arrays are `Unknown[]`; bridge extracts typed code/message and returns an unsubscribe closure | `fails: false`, `reenters: false`, `thread: "program"`, `calls` later, `accepts: no` |

No bridge creates files or state at import. `pid`, `cwd`, `argv`, `chdir`, `exit`, `kill`, `umask`, `hrtime`, `memoryUsage`, `cpuUsage`, `versions` and `uptime` use existing described `process` calls; no native export is added for them. Native subscription unsubscribe closures are wrapped by `src/process/events.ts` into `node:events` `EventSubscription` through the events lane's internal subscription factory; host code defines no subscription class.

### Behavior and contract

- `env`, `environment`, `argv`, `cwd`, `pid`, `platform`, `stdout` and `stderr` keep their existing names. `WriteStream.write(text): void` remains for existing programs; asynchronous writers use `write`/`write` with `Task<void>` and `writable()` returns the shared `node:stream` `Writable` over the same process output. `write` takes `owned<uint8[]>` because the platform may keep the buffer until flush; the bridge copies the bytes before writing so no borrowed `Slice` crosses a callback.
- **No process-wide close on stdio.** `WriteStream.close()` and `end()` affect only that wrapper: they stop new writes after pending work, `isClosed()`/`writableEnded()` report the wrapper state, and the process's own stdout/stderr descriptors stay open for the rest of the program. A shared `Writable` obtained from `writable()` follows the same rule; closing it does not close process stdout/stderr. `stdin()` returns a shared `Readable` over process input; closing that wrapper does not close process stdin. Writing after close fails with `ERR_STREAM_DESTROYED`. `close()` is synchronous and idempotent.
- `stdin()` is lazy and creates no handle at import. `Readable.read(): Task<uint8[] | null>` returns `null` only at EOF. `stdout()`/`stderr()` return `WriteStream` wrappers; `writable()` yields the shared stream type.
- Signalling uses text names from the fixed list (`SIGINT`, `SIGTERM`, `SIGKILL`, `SIGHUP`, `SIGQUIT`, `SIGUSR1`, `SIGUSR2`, `SIGBREAK`, `SIGWINCH`, `SIGSTOP`, `SIGCONT`). Any other text fails with `ERR_INVALID_ARG_VALUE`. A platform that does not support the named signal fails with `ERR_UNKNOWN_SIGNAL`.
- `exit` keeps the existing rule: calling it outside the first thread fails with `ERR_WORKER_UNSUPPORTED_OPERATION`. It terminates the program and never returns. `setExitCode(null)` clears the value; `exitCode()` reads it.
- `hrtime()` returns nanoseconds as `int64` from an arbitrary monotonic origin; the value fits `int64` for a process lifetime and is not truncated. `memoryUsage()` values are bytes as `int64`; `cpuUsage()` values are microseconds as `int64`; `cpuUsage(previous)` subtracts the previous snapshot as Node does. A value beyond the `int64` checked range fails with `ERR_OUT_OF_RANGE`.
- `versions()` is a copied `Map`; changing it does not change the process. `environment()` returns the live environment through `ProcessEnv`: `get` returns `null` when absent, `has` checks presence including an empty value, `set` stores text, `unset` removes it, and `names()` returns a copied key list. Keys and values are text; NUL in either fails with `ERR_INVALID_ARG_VALUE`. `env(name)` is the compatible read of the same live environment.
- Event registration returns `EventSubscription`; `close()` removes only the registered listener and is idempotent; `isClosed()` reports it. `onSignal` accepts the same fixed signal list. There is no shared emitter object, no string event dispatch and no `Unknown[]` argument. Listeners are `owned` callbacks that run on the program thread and are not called after their subscription is closed. `onUncaughtException` installs a listener and delivers the error message and code; Node's process behavior when no listener is installed is unchanged.
- `umask()` reads the current mask and `umask(mask)` sets it, returning the previous mask as Node does. On Windows the result or error is Node's; no wrapper-invented `ENOSYS` is promised.
- Errors are `Error` values whose message starts with the Node or platform code (`ENOENT`, `EACCES`, `ERR_INVALID_ARG_VALUE`, `ERR_OUT_OF_RANGE`, `ERR_WORKER_UNSUPPORTED_OPERATION`, `ERR_UNKNOWN_SIGNAL`). No message text is parsed to build codes.

### Omissions

- `process.stdout.columns`/`rows`, `isTTY`, terminal colour control and `process.stdin.setRawMode`: terminal geometry and TTY state are platform-specific and absent from the portable form.
- `process.report`, diagnostic reports, `process.debugPort` and inspector entry points: debugger/diagnostic tooling, not portable runtime operations.
- `process.connected`, `process.channel`, IPC, `process.send`, `process.disconnect`: raw channel handles and arbitrary serialized values; typed child-process/worker messages cover the portable case.
- `process.abort`, `process.dlopen`, `process.binding`, `process._linkedBinding`, `process.setUncaughtExceptionCaptureCallback`: unsafe or native-handle operations, excluded by policy.
- `process.emitWarning`, `process.setSourceMapsEnabled`, `process.noDeprecation`/`traceDeprecation`/`throwDeprecation`: warnings and source-map hooks have no portable typed channel.
- `process.stdio`, raw file descriptors and `process.stdin.fd`: raw descriptors are platform handles.
- `process.setuid`, `setgid`, `seteuid`, `setegid`, `setgroups`, `initgroups`: privilege changes are platform- and policy-specific; not portable library operations.
- `process.resourceUsage`, `process.availableMemory`, `process.constrainedMemory`, `process.getActiveResourcesInfo`, `process.threadCpuUsage`, `process.features`, `process.allowedNodeEnvironmentFlags`, `process.permission` and `process.execve`: platform accounting or process-image operations outside the portable form.
- Process events other than the listed ones (`warning`, `rejectionHandled`, `multipleResolves`, `SIG*` beyond the fixed list, `newListener`/`removeListener`): not exposed as typed portable subscriptions.

### Tests

`process-argv` (shape and text entries), `process-cwd-chdir` (round trip and `ENOENT`), `process-env-get` (present, absent, empty value), `process-env-set-unset` (visible in child), `process-env-names-copy`, `process-env-invalid-nul`, `process-exit-code` (`setExitCode` visible to a child), `process-exit-worker-error`, `process-stdout-text`, `process-stdout-bytes`, `process-stdout-write-after-close-error`, `process-stdout-close-not-process-wide`, `process-stderr-text`, `process-stderr-close-not-process-wide`, `process-stdin-read-eof`, `process-stdin-close-not-process-wide`, `process-pid-ppid-platform`, `process-version-map-copy`, `process-hrtime-monotonic`, `process-memory-usage-shape`, `process-cpu-usage-shape`, `process-cpu-usage-previous`, `process-signal-invalid`, `process-signal-self-ignored`, `process-exit-event-subscription`, `process-event-subscription-close`, `process-uncaught-exception-listener`, `process-unhandled-rejection-listener`, `process-umask-roundtrip` (POSIX), `process-umask-windows-node-result` (Windows), `process-no-import-side-effect`.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/process-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
