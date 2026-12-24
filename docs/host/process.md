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
    isTTY(): boolean;
    columns(): uint32 | null;
    rows(): uint32 | null;
    writable(): Writable;
    onError(listener: owned<(error: Error) => void>): EventSubscription;
    onDrain(listener: owned<() => void>): EventSubscription;
    onResize(listener: owned<() => void>): EventSubscription;
    finished(): Task<void>;
}

export class ReadStream implements ReadableSource, StreamCompletion {
    constructor(handle: owned<ReadStreamHandle>);
    read(): Task<uint8[] | null>;
    readText(): Task<string | null>;
    close(): void;
    isClosed(): boolean;
    destroyed(): boolean;
    isTTY(): boolean;
    isRaw(): boolean;
    setRawMode(enabled: boolean): void;
    readable(): Readable;
    onError(listener: owned<(error: Error) => void>): EventSubscription;
    values(): AsyncSequence<uint8[]>;
    finished(): Task<void>;
}

export class WarningOptions {
    constructor();
    type: string | null;
    code: string | null;
    detail: string | null;
}

export class ResourceUsage {
    constructor(userCPUTime: int64, systemCPUTime: int64, maxRSS: int64, sharedMemorySize: int64, unsharedDataSize: int64, unsharedStackSize: int64, minorPageFault: int64, majorPageFault: int64, swappedOut: int64, fsRead: int64, fsWrite: int64, ipcSent: int64, ipcReceived: int64, signalsCount: int64, voluntaryContextSwitches: int64, involuntaryContextSwitches: int64);
    readonly userCPUTime: int64;
    readonly systemCPUTime: int64;
    readonly maxRSS: int64;
    readonly sharedMemorySize: int64;
    readonly unsharedDataSize: int64;
    readonly unsharedStackSize: int64;
    readonly minorPageFault: int64;
    readonly majorPageFault: int64;
    readonly swappedOut: int64;
    readonly fsRead: int64;
    readonly fsWrite: int64;
    readonly ipcSent: int64;
    readonly ipcReceived: int64;
    readonly signalsCount: int64;
    readonly voluntaryContextSwitches: int64;
    readonly involuntaryContextSwitches: int64;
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
export function threadCpuUsage(): CpuUsage;
export function threadCpuUsage(previous: CpuUsage): CpuUsage;
export function resourceUsage(): ResourceUsage;
export function availableMemory(): int64;
export function constrainedMemory(): int64;
export function stdout(): WriteStream;
export function stderr(): WriteStream;
export function stdin(): ReadStream;
export function emitWarning(warning: string): void;
export function emitWarning(warning: string, type: string): void;
export function emitWarning(warning: string, type: string, code: string): void;
export function emitWarning(warning: string, options: WarningOptions): void;
export function emitWarning(warning: Error): void;
export function emitWarning(warning: Error, options: WarningOptions): void;
export function onWarning(listener: owned<(warning: Error, type: string, code: string | null, detail: string | null) => void>): EventSubscription;
export function abort(): never;
export function getuid(): uint32;
export function geteuid(): uint32;
export function getgid(): uint32;
export function getegid(): uint32;
export function getgroups(): uint32[];
export function setuid(id: uint32): void;
export function setuid(user: string): void;
export function seteuid(id: uint32): void;
export function seteuid(user: string): void;
export function setgid(id: uint32): void;
export function setgid(group: string): void;
export function setegid(id: uint32): void;
export function setegid(group: string): void;
export function setgroups(groups: uint32[]): void;
export function setgroups(groups: string[]): void;
export function initgroups(user: string, extraGroup: uint32): void;
export function initgroups(user: string, extraGroup: string): void;
export function initgroups(user: uint32, extraGroup: uint32): void;
export function initgroups(user: uint32, extraGroup: string): void;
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
| `stdoutIsTTY()` / `stderrIsTTY()`, `stdoutColumns()` / `stdoutRows()`, `stderrColumns()` / `stderrRows()` | Reads live platform terminal flags and dimensions; absence maps to `null` | `fails: false`, `reenters: false`, `thread: "program"` |
| `stdinIsTTY()` | Reads the platform input terminal flag | `fails: false`, `reenters: false`, `thread: "program"` |
| `onOutputResize(isError, listener)` | Attaches the fixed `resize` event to the selected process output stream and returns an unsubscribe closure | `fails: false`, `reenters: false`, `thread: "program"`, `calls` later, `accepts: no` |
| `emitWarningNative(warning, isError, type, code, detail)` / `onWarningNative(listener)` | Builds Node's warning options record and extracts the Error fields and type/code/detail from warning event arguments | `fails: true` for emit and `false` for subscription, `reenters: false`, `thread: "program"`, `calls` later on listener, `accepts: no` |

No bridge creates files or state at import. `pid`, `cwd`, `argv`, `chdir`, `exit`, `kill`, `umask`, `hrtime`, `memoryUsage`, `cpuUsage`, `threadCpuUsage`, `resourceUsage`, `availableMemory`, `constrainedMemory`, `versions`, `uptime`, `abort`, the user and group functions and the accessor functions use existing described `process` calls or typed branches over them; no native export is added for them. `ReadStream` raw-mode and `isRaw` state use the same `node:tty` typed operations over the shared `Readable` handle from `src/internal/stream.ts`; no duplicate raw-mode state is kept. Native subscription unsubscribe closures are wrapped by `src/process/events.ts` into `node:events` `EventSubscription` through the events lane's internal subscription factory; host code defines no subscription class.

### Behavior and contract

- `env`, `environment`, `argv`, `cwd`, `pid`, `platform`, `stdout` and `stderr` keep their existing names. `WriteStream.write(text): void` remains for existing programs; asynchronous writers use `write`/`write` with `Task<void>` and `writable()` returns the shared `node:stream` `Writable` over the same process output. `write` takes `owned<uint8[]>` because the platform may keep the buffer until flush; the bridge copies the bytes before writing so no borrowed `Slice` crosses a callback.
- **No process-wide close on stdio.** `WriteStream.close()` and `end()` affect only that wrapper: they stop new writes after pending work, `isClosed()`/`writableEnded()` report the wrapper state, and the process's own stdout/stderr descriptors stay open for the rest of the program. A shared `Writable` obtained from `writable()` follows the same rule; closing it does not close process stdout/stderr. `stdin()` returns a `ReadStream` wrapper over the shared `Readable`; closing that wrapper does not close process stdin. Writing after close fails with `ERR_STREAM_DESTROYED`. `close()` is synchronous and idempotent.
- `stdin()` is lazy and creates no handle at import. `ReadStream`'s constructor accepts only the internal handle type from `src/internal/process-handles.ts`. `ReadStream.read(): Task<uint8[] | null>` returns `null` only at EOF; `readText()` decodes UTF-8 incrementally across chunks. `stdout()`/`stderr()` return `WriteStream` wrappers; `writable()` yields the shared stream type and `readable()` yields the shared readable.
- `WriteStream.isTTY()` is true when the underlying output is a terminal. `columns()` and `rows()` return the live terminal width and height in cells as `uint32`, or `null` when the output is not a TTY or reports no size. `onResize` subscribes to the output stream's `resize` event and returns `EventSubscription`; closing the subscription stops future calls. Non-TTY outputs emit no resize.
- `ReadStream.isTTY()` reports terminal input. `readable()` returns the shared `Readable` handle accepted by `node:tty` functions. `ReadStream.setRawMode(enabled)` calls the same `node:tty` raw-mode operation on that handle, and `isRaw()` reads the same native state, so changes made through either surface are visible to the other. `setRawMode` on a closed or non-TTY stream fails with the `node:tty` error code (`ERR_INVALID_STATE`, `ERR_TTY_INIT_FAILED` or `ENOTTY` as Node reports). Closing the wrapper leaves the process input descriptor and raw-mode state owned by the process.
- `WarningOptions` fields default to `null`: `type` null uses Node's default warning type, `code` and `detail` null mean absent. `emitWarning` delivers each warning to registered `onWarning` listeners on the program thread as an `Error` message plus the resolved type, code or `null`, and detail or `null`; without a listener Node's default warning output remains. Wrong option types fail with `ERR_INVALID_ARG_TYPE`, invalid text fails with `ERR_INVALID_ARG_VALUE`, and a listener failure is observed without becoming an unobserved rejection.
- `resourceUsage()` returns a copied snapshot whose CPU times are microseconds, `maxRSS` is kilobytes and size fields are bytes; fault, I/O, IPC, signal and context-switch fields are counts. `availableMemory()` and `constrainedMemory()` return bytes as `int64`; `constrainedMemory()` returns `0` when the platform reports no memory constraint. `threadCpuUsage()` returns the current thread's microsecond user/system snapshot and `threadCpuUsage(previous)` subtracts the previous snapshot in the same way as `cpuUsage`. Values beyond the checked `int64` range fail with `ERR_OUT_OF_RANGE`.
- `getuid`, `geteuid`, `getgid`, `getegid` return current `uint32` ids and `getgroups` returns a copied `uint32[]`. `setuid`, `seteuid`, `setgid`, `setegid` accept a `uint32` id or a user/group name, `setgroups` accepts ids or names, and `initgroups` accepts a user id or name plus a group id or name. Each changes the process credentials or throws Node's or the platform's `Error` with its code at the start; no wrapper-invented `ENOSYS` is promised.
- `abort()` follows the `exit` thread rule: outside the first thread it fails with `ERR_WORKER_UNSUPPORTED_OPERATION`; on the first thread it terminates the program with the platform abort signal and never returns.
- Signalling uses text names from the fixed list (`SIGINT`, `SIGTERM`, `SIGKILL`, `SIGHUP`, `SIGQUIT`, `SIGUSR1`, `SIGUSR2`, `SIGBREAK`, `SIGWINCH`, `SIGSTOP`, `SIGCONT`). Any other text fails with `ERR_INVALID_ARG_VALUE`. A platform that does not support the named signal fails with `ERR_UNKNOWN_SIGNAL`.
- `exit` keeps the existing rule: calling it outside the first thread fails with `ERR_WORKER_UNSUPPORTED_OPERATION`. It terminates the program and never returns. `setExitCode(null)` clears the value; `exitCode()` reads it.
- `hrtime()` returns nanoseconds as `int64` from an arbitrary monotonic origin; the value fits `int64` for a process lifetime and is not truncated. `memoryUsage()` values are bytes as `int64`; `cpuUsage()` values are microseconds as `int64`; `cpuUsage(previous)` subtracts the previous snapshot as Node does. A value beyond the `int64` checked range fails with `ERR_OUT_OF_RANGE`.
- `versions()` is a copied `Map`; changing it does not change the process. `environment()` returns the live environment through `ProcessEnv`: `get` returns `null` when absent, `has` checks presence including an empty value, `set` stores text, `unset` removes it, and `names()` returns a copied key list. Keys and values are text; NUL in either fails with `ERR_INVALID_ARG_VALUE`. `env(name)` is the compatible read of the same live environment.
- Event registration returns `EventSubscription`; `close()` removes only the registered listener and is idempotent; `isClosed()` reports it. `onSignal` accepts the same fixed signal list. There is no shared emitter object, no string event dispatch and no `Unknown[]` argument. Listeners are `owned` callbacks that run on the program thread and are not called after their subscription is closed. `onUncaughtException` installs a listener and delivers the error message and code; Node's process behavior when no listener is installed is unchanged.
- `umask()` reads the current mask and `umask(mask)` sets it, returning the previous mask as Node does. On Windows the result or error is Node's; no wrapper-invented `ENOSYS` is promised.
- Errors are `Error` values whose message starts with the Node or platform code (`ENOENT`, `EACCES`, `ERR_INVALID_ARG_TYPE`, `ERR_INVALID_ARG_VALUE`, `ERR_OUT_OF_RANGE`, `ERR_WORKER_UNSUPPORTED_OPERATION`, `ERR_UNKNOWN_SIGNAL`, `ERR_INVALID_STATE`, `ERR_TTY_INIT_FAILED`, `ENOTTY`). No message text is parsed to build codes.

### Omissions

- `process.report`, diagnostic report records, `process.debugPort` and inspector entry points: `inspector` and `inspector/promises` are excluded by `docs/scope.md`; report objects are open host records with no closed typed field set.
- `process.connected`, `process.channel`, IPC, `process.send`, `process.disconnect`: the form has no raw channel handle or arbitrary serialized value; typed child-process and worker messages carry portable data.
- `process.dlopen`, `process.binding`, `process._linkedBinding`, `process.setUncaughtExceptionCaptureCallback`: the first three require native libraries or raw host handles that the form forbids; the capture callback is a Node execution-context hook with no portable equivalent.
- `process.setSourceMapsEnabled`, `process.noDeprecation`/`traceDeprecation`/`throwDeprecation`: source maps depend on the module loader excluded in `docs/scope.md` (`module`), and deprecation flags are host runtime flags rather than values of this library.
- `process.stdio`, raw file descriptors and `process.stdin.fd`: raw descriptors are platform handles, which the public form cannot contain.
- `process.getActiveResourcesInfo`: `docs/scope.md` excludes `async_hooks` and resource-graph inspection because a portable task has no Node resource identity.
- `process.features`, `process.allowedNodeEnvironmentFlags`, `process.permission` and `process.execve`: these expose host-defined capability keys, a runtime policy graph or process-image replacement with no closed typed value or return to the caller.
- Process events other than the listed ones (`rejectionHandled`, `multipleResolves`, `SIG*` beyond the fixed list, `newListener`/`removeListener`): the form has no string event dispatch or shared emitter object; typed `on*` subscriptions are the event surface.

### Tests

`process-argv` (shape and text entries), `process-cwd-chdir` (round trip and `ENOENT`), `process-env-get` (present, absent, empty value), `process-env-set-unset` (visible in child), `process-env-names-copy`, `process-env-invalid-nul`, `process-exit-code` (`setExitCode` visible to a child), `process-exit-worker-error`, `process-stdout-text`, `process-stdout-bytes`, `process-stdout-write-after-close-error`, `process-stdout-close-not-process-wide`, `process-stderr-text`, `process-stderr-close-not-process-wide`, `process-stdin-read-eof`, `process-stdin-close-not-process-wide`, `process-pid-ppid-platform`, `process-version-map-copy`, `process-hrtime-monotonic`, `process-memory-usage-shape`, `process-cpu-usage-shape`, `process-cpu-usage-previous`, `process-signal-invalid`, `process-signal-self-ignored`, `process-exit-event-subscription`, `process-event-subscription-close`, `process-uncaught-exception-listener`, `process-unhandled-rejection-listener`, `process-umask-roundtrip` (POSIX), `process-umask-windows-node-result` (Windows), `process-no-import-side-effect`, `process-stdout-tty-shape` (or skip report on non-TTY), `process-stdout-resize-subscription` (pseudo-terminal or skip), `process-stdin-tty-raw-mode` (pseudo-terminal or skip), `process-stdin-raw-mode-non-tty-error`, `process-warning-emit`, `process-warning-options`, `process-warning-subscription-close`, `process-resource-usage-shape`, `process-available-constrained-memory`, `process-thread-cpu-usage-shape`, `process-user-group-read`, `process-user-group-invalid`, `process-abort-worker-error`, `process-abort-child-signal` (child process checks abort termination without killing the runner).


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/process-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
