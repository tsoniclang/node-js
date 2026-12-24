## node:worker_threads

Product tree:

    src/worker_threads.ts               public node:worker_threads
    src/worker_threads/options.ts       internal: WorkerOptions/ResourceLimits conversion
    src/worker_threads/messages.ts      internal: text/bytes message validation and copies
    src/worker_threads/streams.ts       internal: wraps worker pipes as node:stream Readable/Writable
    src/worker_threads/events.ts        internal: typed listeners to node:events EventSubscription
    src/worker_threads/native.ts        internal declarations for the native bridge
    src/worker_threads.mjs              native bridge over bare "worker_threads"
    src/worker_threads.rules.json       facts for the native declarations
    docs/host/worker_threads.md

`src/worker_threads/options.ts`, `messages.ts`, `streams.ts`, `events.ts` and `native.ts` are listed in `tsonic.json` `internal`. `node:stream` supplies `Readable`/`Writable` and `node:events` supplies `EventSubscription` (external lane dependency; no local stream or subscription classes). Task/Promise conversion at the native boundary follows the common JavaScript backend design; no runtime is added here and no native function is assumed to return a `Task` from a `Promise`.

```ts
export class ResourceLimits {
    constructor();
    maxOldGenerationSizeMb: uint32 | null;
    maxYoungGenerationSizeMb: uint32 | null;
    codeRangeSizeMb: uint32 | null;
    stackSizeMb: uint32 | null;
}

export class WorkerOptions {
    constructor();
    execArgv: owned<string[]> | null;
    env: Map<string, string> | null;
    argv: owned<string[]> | null;
    resourceLimits: ResourceLimits | null;
    stdin: boolean | null;
    stdout: boolean | null;
    stderr: boolean | null;
    workerDataText: string | null;
    workerDataBytes: owned<uint8[]> | null;
    name: string | null;
}

export class Worker {
    private constructor();
    postMessageText(data: string): void;
    postMessageBytes(data: owned<uint8[]>): void;
    terminate(): Task<int32>;
    ref(): void;
    unref(): void;
    threadId(): int32;
    stdin(): Writable | null;
    stdout(): Readable;
    stderr(): Readable;
    onMessageText(listener: owned<(message: string) => void>): EventSubscription;
    onMessageBytes(listener: owned<(message: uint8[]) => void>): EventSubscription;
    onMessageError(listener: owned<(message: string) => void>): EventSubscription;
    onError(listener: owned<(message: string, code: string) => void>): EventSubscription;
    onExit(listener: owned<(code: int32) => void>): EventSubscription;
    onOnline(listener: owned<() => void>): EventSubscription;
}

export class MessagePort {
    private constructor();
    postMessageText(data: string): void;
    postMessageBytes(data: owned<uint8[]>): void;
    close(): void;
    isClosed(): boolean;
    start(): void;
    onMessageText(listener: owned<(message: string) => void>): EventSubscription;
    onMessageBytes(listener: owned<(message: uint8[]) => void>): EventSubscription;
    onMessageError(listener: owned<(message: string) => void>): EventSubscription;
    onClose(listener: owned<() => void>): EventSubscription;
}

export class BroadcastChannel {
    constructor(name: string);
    name(): string;
    postMessageText(data: string): void;
    postMessageBytes(data: owned<uint8[]>): void;
    close(): void;
    isClosed(): boolean;
    onMessageText(listener: owned<(message: string) => void>): EventSubscription;
    onMessageBytes(listener: owned<(message: uint8[]) => void>): EventSubscription;
    onMessageError(listener: owned<(message: string) => void>): EventSubscription;
}

export function isMainThread(): boolean;
export function threadId(): int32;
export function parentPort(): MessagePort | null;
export function workerDataText(): string | null;
export function workerDataBytes(): uint8[] | null;
export function spawnWorker(filename: string, options: WorkerOptions | null): Worker;
```

### JavaScript implementation

The supplied evidence in `.analysis/what-programs-need.md` records that the reader left `WorkerOptions` out; `@types/node` also gives `argv: any[]`, `workerData: any`, `transferList`, `env: SHARE_ENV` and event argument arrays `[err: unknown]`/`[value: any]`. Direct described calls cannot build the typed option object or typed listeners without `Unknown`/casts. One small native file is used; every export is named and justified:

| Bridge export in `src/worker_threads.mjs` | Why it is not expressible by the description | Rules facts (`src/worker_threads.rules.json`) |
| --- | --- | --- |
| `createWorker(filename, options)` | `WorkerOptions` is left out by the reader and options contain `any`/`transferList`/`SHARE_ENV`; bridge builds only the typed subset and returns an internal worker handle | `fails: true`, `reenters: false`, `thread: "program"`, `keeps: false` |
| `terminateWorker(handle, done)` | Node returns a Promise; completion is delivered to an owned callback and converted by the common task design | `fails: true`, `reenters: false`, `thread: "program"`, `calls` later once, `accepts: no` |
| `postWorkerMessage(handle, kind, data)` | Structured-clone message API takes `any`; bridge sends only text or a byte copy | `fails: true`, `reenters: false`, `thread: "program"` |
| `onWorkerMessage/onWorkerError/onWorkerExit/onWorkerOnline/onWorkerMessageError(handle, listener)` | Event arguments are `any`/`unknown`; bridge extracts text, bytes copy, code or exit number and returns an unsubscribe closure | `fails: false`, `reenters: false`, `thread: "program"`, `calls` later, `accepts: no` |
| `workerStdio(handle, which)` | Returns a pipe handle to `src/worker_threads/streams.ts`; `stdin` is null when disabled | `fails: false`, `reenters: false`, `thread: "program"` |
| `workerRef/workerUnref/workerThreadId` | Handle reads/writes; no public platform worker object | `fails: false`, `reenters: false`, `thread: "program"` |
| `mainThread/currentThreadId/parentPortHandle/workerDataKind/workerDataBytes` | Module-level worker runtime values are read as functions; bytes are copied into a Tsonic array | `fails: false`, `reenters: false`, `thread: "program"` |
| `createBroadcastChannel(name)`, `channelPost/Close/OnMessage` | Channel event arguments are `any`; bridge sends/receives text or byte copies only | `fails: true` for post/close, `false` for reads; `reenters: false`, `thread: "program"`, `calls` later on listeners |

No bridge returns a `Promise` to Tsonic. Task completion uses the owned callback and the common conversion design.

### Behavior and contract

- A worker entry is a JavaScript module file path passed to `spawnWorker(filename, options)`. It is not a built-in Tsonic thread and not an `eval` code string. The language's own threads do not replace worker JS entry files; this module loads a real JS entry file, as Node does. `filename` is absolute or relative to the current working directory; a missing or unreadable file is reported through `onError` with `ENOENT`/`EACCES` (and then the exit event), not thrown from `spawnWorker`. `spawnWorker` creates the worker only when called. `options.eval` is omitted, not simulated.
- `isMainThread()` and `threadId()` are functions because their values exist only at run time; `isMainThread()` is true on the first thread and false in a worker. `parentPort()` is the worker's message port and `null` on the first thread. `workerDataText()`/`workerDataBytes()` read the typed data given to this worker. Nothing runs at import.
- `WorkerOptions` arrays and bytes retained by the worker are `owned` (`execArgv`, `argv`, `workerDataBytes`); `env` is a text map copied at call time, `null` inherits the current environment. `argv` entries are text. `resourceLimits` fields are optional (`uint32 | null`, null means Node's default). Node flag text in `execArgv` is validated by Node and its code is preserved. `stdin`/`stdout`/`stderr` are `boolean | null`; null uses Node's default.
- `workerDataText` and `workerDataBytes` carry one value of one kind. If both are non-null, `spawnWorker` fails with `ERR_INVALID_ARG_VALUE`. No arbitrary structured-clone tree is exposed. On the worker side, requesting the wrong kind returns `null`; requesting bytes returns a copy owned by the caller.
- Messages are text or bytes only. `postMessageBytes` copies the bytes before returning; the sender may reuse its input. A receiving byte listener gets an owned `uint8[]`. A text listener receives only text and a byte listener only byte messages; an unsupported structured-clone value sent by a plain JS entry is never exposed as an `Unknown` value. Listeners return `EventSubscription`; closing a subscription removes only that listener. After `terminate()` completes, no message listener is called. `MessagePort` must be started with `start()` when required by Node; `parentPort()` is already active.
- `terminate()` returns `Task<int32>` resolving to the worker exit code. A second call fails with `ERR_WORKER_ALREADY_TERMINATED`. Waiting for `onExit` is not required for termination to finish. `exitCode` is available through the `onExit` event; no platform worker object is exposed.
- Streams: `stdin()` is a shared `Writable` when `stdin` is true and `null` otherwise. `stdout()` and `stderr()` are shared `Readable` streams as Node exposes them; with the option off Node forwards their data to the parent process output. The shared contract applies: `Readable.read(): Task<uint8[] | null>` returns `null` only at EOF; `Writable.write(data: owned<uint8[]>)`, `writeText(data: string)` and `end()` return `Task<void>`; `close(): void` and `isClosed(): boolean` are explicit. Writes after close fail with `ERR_STREAM_DESTROYED`. Closing a wrapper never closes process-wide stdio. `src/worker_threads/streams.ts` only calls the internal stream-lane adapter; it defines no stream class.
- `MessagePort` is supplied by `parentPort()` (private constructor). `close()` is idempotent and makes later posts fail with `ERR_CLOSED_MESSAGE_PORT`; `isClosed()` reports it. `BroadcastChannel` is constructed by the caller with a text name, exposes that name through `name()` because a handle has no visible fields, delivers only within the same process, and has the same close/isClosed rules. No raw port or channel handle is public.
- Errors are `Error` values whose message starts with the Node or platform code. Listeners run on the program thread; their arguments are typed values, never `Unknown` or raw platform objects.

### Omissions

- Arbitrary structured clone (`workerData`/`postMessage` of objects, arrays, maps, errors), `SharedArrayBuffer`, `Atomics`, transfer lists, `markAsUntransferable` and `workerData` of any type: arbitrary object trees are outside the form; text and owned bytes carry portable data. A plain JS entry may still send other values to Node, but the wrapper never converts them into public values.
- `WorkerOptions.eval`, `eval` code strings, `SHARE_ENV`, `trackUnmanagedFds`: eval conflicts with the JS-entry-file model; `SHARE_ENV` is a symbol and shared mutable environment is omitted; unmanaged fd tracking is platform-only.
- `setEnvironmentData`/`getEnvironmentData`: process-wide dynamic values are replaced by explicit options and process environment.
- `Worker.resourceLimits` readback, `worker.threadName` readback, `worker.performance`, `cpuUsage`, `getHeapSnapshot`, `getHeapStatistics`, `startCpuProfile`, `startHeapProfile`: platform accounting/profiling handles and readback objects are omitted; memory limits are input-only.
- `MessageChannel`, port transfer/`receiveMessageOnPort`, `moveMessagePortToContext`, `MessageEvent` objects and `once` helpers: port creation/transfer requires transfer lists and raw handles; `parentPort()` is the typed port entry point. A future explicit port-construction function can be added without changing these signatures.
- `workerData` and `postMessage` numeric/boolean/array primitives beyond text and bytes, and `worker.on('message')` string dispatch: typed text/bytes methods cover portable data without `Unknown`.
- `workerFilename()`/`workerThreadsCount()`/`receiveWorkerMessagePort()` from the draft: removed because Node exposes no such operations; worker entry is known through `process.argv`/`workerData` and port through `parentPort()`.
- Worker admission `resourceLimits` validation of stack sizes and platform-specific flag validation beyond Node's own error codes: Node validates and the wrapper passes its code.

### Tests

`worker-is-main-thread`, `worker-thread-id-meaning`, `worker-spawn-text-message`, `worker-spawn-bytes-message`, `worker-message-copy-safety`, `worker-message-kind-separation`, `worker-data-text`, `worker-data-bytes`, `worker-data-both-error`, `worker-options-env`, `worker-options-argv`, `worker-options-exec-argv`, `worker-options-resource-limits-null-defaults`, `worker-options-stdin-null`, `worker-terminate-code`, `worker-terminate-twice-error`, `worker-exit-event`, `worker-error-event-missing-file`, `worker-stdin-write`, `worker-stdout-read`, `worker-stderr-read`, `worker-stdio-close-not-process-wide`, `worker-broadcast-text`, `worker-broadcast-bytes`, `worker-broadcast-name`, `worker-broadcast-close-error`, `worker-broadcast-is-closed`, `worker-parent-port-null-main`, `worker-parent-port-close-idempotent`, `worker-event-subscription-close`, `worker-no-import-side-effect`.
