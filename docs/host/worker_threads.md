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

`src/worker_threads/options.ts`, `messages.ts`, `streams.ts`, `events.ts` and `native.ts` are listed in `tsonic.json` `internal`. `node:stream` supplies `Readable`/`Writable` and `node:events` supplies `EventSubscription` (external lane dependency; no local stream or subscription classes). Task/Promise conversion at the native boundary follows the common JavaScript backend design; no runtime is added here and native waits return Promises.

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
    execArgv: string[] | null;
    env: Map<string, string> | null;
    argv: string[] | null;
    resourceLimits: ResourceLimits | null;
    stdin: boolean | null;
    stdout: boolean | null;
    stderr: boolean | null;
    workerData: string | uint8[] | null;
    name: string | null;
}

export class Worker {
    constructor(filename: string);
    constructor(filename: string, options: WorkerOptions);
    postMessage(data: string): void;
    postMessage(data: owned<uint8[]>): void;
    postMessage(data: string, port: MessagePort): void;
    postMessage(data: owned<uint8[]>, port: MessagePort): void;
    terminate(): Task<int32>;
    ref(): void;
    unref(): void;
    threadId(): int32;
    resourceLimits(): ResourceLimits;
    threadName(): string | null;
    readonly stdin: Writable | null;
    readonly stdout: Readable;
    readonly stderr: Readable;
    onMessage(listener: owned<(message: string | uint8[], ports: MessagePort[]) => void>): EventSubscription;
    onMessageError(listener: owned<(error: Error) => void>): EventSubscription;
    onError(listener: owned<(error: Error) => void>): EventSubscription;
    onExit(listener: owned<(code: int32) => void>): EventSubscription;
    onOnline(listener: owned<() => void>): EventSubscription;
}

export class MessagePort {
    constructor(handle: owned<MessagePortHandle>);
    postMessage(data: string): void;
    postMessage(data: owned<uint8[]>): void;
    postMessage(data: string, port: MessagePort): void;
    postMessage(data: owned<uint8[]>, port: MessagePort): void;
    close(): void;
    isClosed(): boolean;
    start(): void;
    onMessage(listener: owned<(message: string | uint8[], ports: MessagePort[]) => void>): EventSubscription;
    onMessageError(listener: owned<(error: Error) => void>): EventSubscription;
    onClose(listener: owned<() => void>): EventSubscription;
}

export class MessageChannel {
    constructor();
    readonly port1: MessagePort;
    readonly port2: MessagePort;
}

export class BroadcastChannel {
    constructor(name: string);
    name(): string;
    postMessage(data: string): void;
    postMessage(data: owned<uint8[]>): void;
    close(): void;
    isClosed(): boolean;
    onMessage(listener: owned<(message: string | uint8[]) => void>): EventSubscription;
    onMessageError(listener: owned<(error: Error) => void>): EventSubscription;
}

export function isMainThread(): boolean;
export function threadId(): int32;
export function parentPort(): MessagePort | null;
export function workerData(): string | uint8[] | null;
```

### JavaScript implementation

The supplied evidence in `.analysis/what-programs-need.md` records that the reader left `WorkerOptions` out; `@types/node` also gives `argv: any[]`, `workerData: any`, `transferList`, `env: SHARE_ENV` and event argument arrays `[err: unknown]`/`[value: any]`. Direct described calls cannot build the typed option object or typed listeners without `Unknown`/casts. One small native file is used; every export is named and justified:

| Bridge export in `src/worker_threads.mjs` | Why it is not expressible by the description | Rules facts (`src/worker_threads.rules.json`) |
| --- | --- | --- |
| `createWorker(filename, options)` | `WorkerOptions` is left out by the reader and options contain `any`/`transferList`/`SHARE_ENV`; bridge builds only the typed subset and returns an internal worker handle | `fails: true`, `reenters: false`, `thread: "program"`, `keeps: false` |
| `terminateWorker(handle, done)` | Node returns a Promise; completion is delivered to an owned callback and converted by the common task design | `fails: true`, `reenters: false`, `thread: "program"`, `calls` later once, `accepts: no` |
| `postWorkerMessage(handle, kind, data, transferPort)` | Structured-clone message API takes `any`; bridge sends only text or a byte copy and moves an optional internal port handle into the transfer list | `fails: true`, `reenters: false`, `thread: "program"` |
| `onWorkerMessage/onWorkerError/onWorkerExit/onWorkerOnline/onWorkerMessageError(handle, listener)` | Event arguments are `any`/`unknown`; bridge extracts text, bytes copy, transferred port handles, code or exit number and returns an unsubscribe closure; error arguments are converted to `Error` | `fails: false`, `reenters: false`, `thread: "program"`, `calls` later, `accepts: no` |
| `workerStdio(handle, which)` | Returns a pipe handle to `src/worker_threads/streams.ts`; `stdin` is null when disabled | `fails: false`, `reenters: false`, `thread: "program"` |
| `workerRef/workerUnref/workerThreadId` | Handle reads/writes; no public platform worker object | `fails: false`, `reenters: false`, `thread: "program"` |
| `workerResourceLimitMaxOldGenerationSizeMb/workerResourceLimitMaxYoungGenerationSizeMb/workerResourceLimitCodeRangeSizeMb/workerResourceLimitStackSizeMb(handle)` and `workerThreadName(handle)` | Read effective limit fields and configured name as `uint32 | null` or `string | null` without returning a platform limits object | `fails: false`, `reenters: false`, `thread: "program"` |
| `mainThread/currentThreadId/parentPortHandle/workerDataKind/workerDataPayload` | Module-level worker runtime values are read as functions; byte payloads are copied into a Tsonic array | `fails: false`, `reenters: false`, `thread: "program"` |
| `createMessageChannel()`, `portPostMessage/portStart/portClose/portIsClosed` | Creates two internal port handles; port posts send text or owned bytes and move an optional transferred port | `fails: true` for create/post/start, `false` for reads; `reenters: false`, `thread: "program"` |
| `onPortMessage/onPortMessageError/onPortClose(port, listener)` | Port event arguments are `any`/`unknown`; bridge extracts text, bytes copy, transferred port handles or `Error` and returns an unsubscribe closure | `fails: false`, `reenters: false`, `thread: "program"`, `calls` later, `accepts: no` |
| `createBroadcastChannel(name)`, `channelPost/Close/OnMessage` | Channel event arguments are `any`; bridge sends/receives text or byte copies and converts errors to `Error` | `fails: true` for post/close, `false` for reads; `reenters: false`, `thread: "program"`, `calls` later on listeners |

Native async operations return a Promise. The target handles conversion to and from Task. `src/worker_threads/options.ts`, `messages.ts`, `streams.ts` and `events.ts` are pure wrappers: they perform value validation, copies and Task observation with no platform access. All platform access is confined to `src/worker_threads/native.ts` and `src/worker_threads.mjs`.

### Behavior and contract

- A worker entry is a JavaScript module file path passed to `new Worker(filename, options)`. It is not a built-in Tsonic thread and not an `eval` code string. The language's own threads do not replace worker JS entry files; this module loads a real JS entry file, as Node does. `filename` is absolute or relative to the current working directory; a missing or unreadable file is reported through `onError` with `ENOENT`/`EACCES` (and then the exit event), not thrown from `new Worker`. `new Worker` creates the worker only when called. `options.eval` is omitted, not simulated.
- `isMainThread()` and `threadId()` are functions because their values exist only at run time; `isMainThread()` is true on the first thread and false in a worker. `parentPort()` is the worker's message port and `null` on the first thread. `workerData()` reads the typed data given to this worker and returns text, owned bytes or `null`. Nothing runs at import.
- `WorkerOptions` arrays and bytes retained by the worker are `owned` (`execArgv`, `argv`, `workerData`); `env` is a text map copied at call time, `null` inherits the current environment. `argv` entries are text. `name` is copied text or `null`. `resourceLimits` fields are optional (`uint32 | null`, null means Node's default). Node flag text in `execArgv` is validated by Node and its code is preserved. `stdin`/`stdout`/`stderr` are `boolean | null`; null uses Node's default. `resourceLimits()` returns a copied `ResourceLimits` of the worker's effective limits, so changing it does not change the worker; `threadName()` returns the configured name or `null`.
- The value in workerData is either text, independent bytes or null. Both non-null forms are delivered by value.
- Messages are text or bytes only. `postMessage` copies bytes before returning; the sender may reuse its input. `onMessage` is one method on `Worker`, `MessagePort` and `BroadcastChannel`: it receives `message: string | uint8[]` (owned bytes for a byte message). Worker and port listeners also receive `ports: MessagePort[]`, empty when no port was transferred. An unsupported structured-clone value sent by a plain JS entry is never exposed as an `Unknown` value. The `postMessage(data, port)` overloads transfer one port: ownership moves to the receiver, the sender port is closed and later uses fail with `ERR_CLOSED_MESSAGE_PORT`. Listeners return `EventSubscription`; closing a subscription removes only that listener. After `terminate()` completes, no message listener is called. `MessagePort` must be started with `start()` when required by Node; `parentPort()` is already active.
- `terminate()` returns `Task<int32>` resolving to the worker exit code. A second call fails with `ERR_WORKER_ALREADY_TERMINATED`. Waiting for `onExit` is not required for termination to finish. `exitCode` is available through the `onExit` event; no platform worker object is exposed.
- Streams: `stdin()` is a shared `Writable` when `stdin` is true and `null` otherwise. `stdout()` and `stderr()` are shared `Readable` streams as Node exposes them; with the option off Node forwards their data to the parent process output. The shared contract applies: `Readable.read(): Task<uint8[] | null>` returns `null` only at EOF; `Writable.write(data: owned<uint8[]>)`, `write(data: string)` and `end()` return `Task<void>`; `close(): void` and `isClosed(): boolean` are explicit. Writes after close fail with `ERR_STREAM_DESTROYED`. Closing a wrapper never closes process-wide stdio. `src/worker_threads/streams.ts` only calls the internal stream-lane adapter; it defines no stream class.
- `MessageChannel` is constructed by the caller and exposes `port1` and `port2` as owned readonly `MessagePort` handles; closing or transferring through either alias affects the same native port. `MessagePort` is supplied by `parentPort()` and `MessageChannel` (its constructor accepts only the internal handle from `src/internal/worker_threads-handles.ts`). `close()` is idempotent and makes later posts fail with `ERR_CLOSED_MESSAGE_PORT`; `isClosed()` reports it. `BroadcastChannel` is constructed by the caller with a text name, exposes that name through `name()` because a handle has no visible fields, delivers only within the same process, and has the same close/isClosed rules. No raw port or channel handle is public.
- Errors are `Error` values whose message starts with the Node or platform code. Every `onError` and `onMessageError` callback receives an `Error`, never text or a platform object. Listeners run on the program thread; their arguments are typed values, never `Unknown` or raw platform objects.

### Omissions

- Arbitrary structured clone (`workerData`/`postMessage` of objects, arrays, maps, errors), `SharedArrayBuffer`, `Atomics`, transferable `ArrayBuffer` entries, `markAsUntransferable` and `workerData` of any type: the form has no arbitrary object tree, shared memory or `Symbol`; text, owned bytes and transferred `MessagePort` handles carry portable data. A plain JS entry may still send other values to Node, but the wrapper never converts them into public values.
- `WorkerOptions.eval`, `eval` code strings, `SHARE_ENV`, `trackUnmanagedFds`: `eval` evaluation belongs to the JS contexts excluded by `docs/scope.md` (`vm`, `module`); `SHARE_ENV` is a `Symbol` and shared mutable environment is not in the form; unmanaged file-descriptor tracking is a raw host handle.
- `setEnvironmentData`/`getEnvironmentData`: process-wide values use arbitrary structured clone with no closed value type; explicit options and the process environment replace them.
- `worker.performance`, `cpuUsage`, `getHeapSnapshot`, `getHeapStatistics`, `startCpuProfile`, `startHeapProfile`: heap, CPU and profiling handles belong to `v8`, which `docs/scope.md` excludes, and have no portable value form.
- `receiveMessageOnPort`, `moveMessagePortToContext`, `MessageEvent` objects and `once` helpers: `receiveMessageOnPort` returns dynamic event records with transfer lists; `moveMessagePortToContext` requires JS contexts excluded by `docs/scope.md` (`vm`); `once` duplicates the single `EventSubscription` form.
- `workerData` and `postMessage` numeric/boolean/array primitives beyond text and bytes, and `worker.on('message')` string dispatch: the closed value union is `string | uint8[]` plus transferred ports; the form has no `Unknown` or string event dispatch.

### Tests

`worker-is-main-thread`, `worker-thread-id-meaning`, `worker-spawn-text-message`, `worker-spawn-bytes-message`, `worker-message-copy-safety`, `worker-message-union-shape`, `worker-message-error-is-error`, `worker-data-text`, `worker-data-bytes`, `worker-data-both-error`, `worker-options-env`, `worker-options-argv`, `worker-options-exec-argv`, `worker-options-name`, `worker-options-resource-limits-null-defaults`, `worker-resource-limits-read`, `worker-resource-limits-copy`, `worker-thread-name`, `worker-options-stdin-null`, `worker-terminate-code`, `worker-terminate-twice-error`, `worker-exit-event`, `worker-error-event-missing-file`, `worker-stdin-write`, `worker-stdout-read`, `worker-stderr-read`, `worker-stdio-close-not-process-wide`, `worker-broadcast-text`, `worker-broadcast-bytes`, `worker-broadcast-name`, `worker-broadcast-close-error`, `worker-broadcast-is-closed`, `worker-channel-ports-present`, `worker-channel-port-transfer`, `worker-channel-close-alias`, `worker-channel-transfer-sender-closed`, `worker-port-on-message-ports`, `worker-parent-port-null-main`, `worker-parent-port-close-idempotent`, `worker-event-subscription-close`, `worker-no-import-side-effect`.


### Entry points

The caller names an independently built program by its platform path. A
project can supply that path at launch or obtain it relative to its installed
files. On JavaScript this is the emitted entry module. No compilation,
evaluation of supplied source text or resolution of Tsonic module names occurs
inside Worker. An in-program function that should run in parallel uses the
language thread facility. Check a built entry, missing file, failure before
the first message and normal termination.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/worker_threads-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
