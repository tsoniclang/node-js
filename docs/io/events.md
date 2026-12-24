# node:events

## node:events

```ts
export class EventSubscription {
    private constructor();
    close(): void;
    isClosed(): boolean;
}

export class EventEmitter<T extends Copyable> {
    constructor();
    on(event: string, listener: owned<(value: T) => void>): EventSubscription;
    addListener(event: string, listener: owned<(value: T) => void>): EventSubscription;
    once(event: string, listener: owned<(value: T) => void>): EventSubscription;
    onError(listener: owned<(error: Error) => void>): EventSubscription;
    emit(event: string, value: T): boolean;
    emitError(error: Error): boolean;
    removeAllListeners(event: string | null): void;
    listenerCount(event: string): uint32;
    eventNames(): string[];
    getMaxListeners(): uint32;
    setMaxListeners(count: uint32): void;
}

export function once<T extends Copyable>(emitter: EventEmitter<T>, event: string): Task<T>;
export function on<T extends Copyable>(emitter: EventEmitter<T>, event: string): AsyncSequence<T>;
export function listenerCount<T extends Copyable>(emitter: EventEmitter<T>, event: string): uint32;
export function eventNames<T extends Copyable>(emitter: EventEmitter<T>): string[];
export function getMaxListeners<T extends Copyable>(emitter: EventEmitter<T>): uint32;
export function setMaxListeners<T extends Copyable>(emitter: EventEmitter<T>, count: uint32): void;
export function defaultMaxListeners(): uint32;
export function setDefaultMaxListeners(count: uint32): void;
```

`T` is the payload of one event name and is bounded by `Copyable`. Payloads are copied explicitly with `copy(value)` for each listener, so listeners never share an owner; handles and other owners are not payloads (they are passed by the same handle only through the owner's own typed subscription method, such as `FSWatcher.onEvent`). Events with no payload use `EventEmitter<null>`. Heterogeneous payloads on one emitter are an omission below.

**Behavior and ownership.** `EventEmitter<T>` is a handle with one private native Node `EventEmitter` field. It is never returned, accepted in an exported signature, or inspected by a program. A listener is `owned`; the emitter keeps it until `EventSubscription.close()` removes it, a `once` listener runs once, or `removeAllListeners` runs. `close()` is idempotent and may be called after the emitter has dropped the listener. `emit` calls listeners synchronously on the program thread in registration order and gives each a separate copy of `value`. Node snapshots the listener list when `emit` starts: removing or closing a subscription during that `emit` does not suppress a listener already in that call, and takes effect for later emits. A listener that throws stops `emit` and the same error leaves `emit`; later listeners do not run. `emit` returns `true` only when at least one listener ran. `removeAllListeners(null)` removes every event and the error channel; a string removes one event. `listenerCount` counts registered listeners including pending `once` listeners; `listenerCount("error")` counts the error channel. `setMaxListeners(0)` means unlimited; a positive `uint32` is the warning threshold, not a cap. There is no additional numeric cap in this form other than the `uint32` input range and host limits. `defaultMaxListeners` is read and written through functions because a module runs nothing when loaded.

**Error event.** Node treats `"error"` specially: emitting it without a listener throws the error. That is not suppressed here. The error channel is modelled separately as `onError(listener: owned<(error: Error) => void>)` and `emitError(error: Error)`. `emitError` runs the registered error listeners in order and returns `true`; when none is registered it throws the same `error`, as Node does. `emit` with the reserved event name `"error"` fails with `ERR_INVALID_ARG_VALUE` before the native call so the semantics cannot be bypassed. `EventSubscription` returned by `onError` is the same non-generic type as all other subscriptions.

**Waiting and sequences.** `once(emitter, event)` returns a `Task<T>` that settles with a copy of the next payload. The task owns a temporary subscription; it is removed when the task settles, fails, or its owner releases the waiting task under the language's task-close rules (part 15). It does not remove unrelated listeners. `on(emitter, event)` returns an `AsyncSequence<T>` produced by a Tsonic async generator in `src/events.ts` over the bridge's one-shot wait operation, not by the native file: each step awaits one payload copy, closing the sequence closes its subscription, and ending the emitter ends the sequence. `AsyncSequence` construction is therefore a dependency on async generators (part 15); if library-produced `AsyncSequence<T>` is not available, `on` is omitted and `once` remains. No native file constructs or yields an `AsyncSequence`.

**Native representation and bridge.** The private native field is the only place a platform object is held. There is no numeric handle, registry, opaque module ID, or exported platform type. Node's `EventEmitter.on/once/emit` descriptions take `any[]`, so they are omitted by part 14. The internal bridge `src/events.mjs` is justified only for these erased event calls:

- `subscribe(emitter, event, callback, once): SubscriptionToken`
- `unsubscribe(token): void`
- `emitEvent(emitter, event, value): boolean`
- `countListeners(emitter, event): uint32`
- `listenerNames(emitter): string[]`
- `removeListeners(emitter, event): void`
- `maxListeners(emitter): uint32`
- `setMaxListeners(emitter, count): void`
- `defaultMax(): uint32`, `setDefaultMax(count): void`

`src/events.rules.json` declares exact types, `calls` (`during` for `emit`/`once`; `later` for subscriptions), `accepts: native` for stored callbacks whose exceptions emerge from a later emit, `thread: program`, and `requires: nothing`. The bridge returns a token only inside the library and never to a program; the token is held privately by `EventSubscription`. The bridge does no caching and starts nothing at import time. Operations that return towards Tsonic return a Promise for each asynchronous result: Task/Promise conversion at the native boundary follows the common JavaScript backend design and is not implemented in this module or its runtime.

**Errors.** A listener failure propagates as the same `Error` out of `emit` and `emitError`, and as the failing `Task`/`AsyncSequence` step for `once`/`on`. An unhandled `emitError` throws its argument. `setMaxListeners` and `setDefaultMaxListeners` accept every `uint32`; negative and fractional counts cannot be expressed by the type. Closing an already closed subscription or sequence is a no-op.

**Product files.**
```
src/events.ts
src/events.mjs
src/events.rules.json
```
`src/events.ts` is the only public module; `src/events.mjs` and its rules are internal to the library.

**Omissions.**
- `off`, `removeListener`, `prependListener`, `prependOnceListener`: listener identity comparison is not available for owned function values and would require sharing a function handle; use the returned `EventSubscription.close()`.
- `rawListeners`, `getEventListeners`, `listeners`: handing out stored owned listeners would duplicate a function handle; listeners stay owned by the emitter.
- `EventEmitter.captureRejections`, `captureRejectionSymbol`, `errorMonitor`, `EventEmitterAsyncResource`: symbols and promise-rejection hooks are not part of the form (design section 4, no `Symbol`/subclass/prototype); no program need.
- `EventEmitter` target as a base class and custom event maps: no subclassing; heterogeneous event payloads on one emitter would need a typed event-map language feature (compiler request: generic classes over a map of event names to payload types).
- `addAbortListener`, `setMaxListeners` options with `AbortSignal`: no abort-signal type in the form; cancellation is `EventSubscription.close()`.
- Error payload as a generic `T`: `Error` is not `Copyable`; the dedicated `onError`/`emitError` channel keeps Node's throwing semantics without a shared or borrowed error value.
- `on` and `once` over `EventEmitter` payloads that are handles: not expressible through `Copyable`; owners provide their own concrete subscription methods.

**Tests** (product paths under `contract/cases/events/`):
- `on-emit-basic.ts/.out`: two listeners, registration order, boolean results.
- `once-and-close.ts/.out`: once fires once; close before emit suppresses listener; double close.
- `listener-throw.ts/.out`: emit propagates the thrown error and later listeners do not run.
- `remove-during-emit.ts/.out`: a listener closed during the current emit still runs in that call and not in the next.
- `remove-all-and-count.ts/.out`: removeAllListeners with a name and with `null`; listenerCount and eventNames.
- `max-listeners.ts/.out`: set/get max, zero unlimited, default setter.
- `error-unhandled-throws.ts/.out`: `emitError` with no listener throws the same error; with listener returns true.
- `once-await.ts/.out`: `await once(emitter, "ready")`; dropping an awaited task removes the temporary listener.
- `on-sequence.ts/.out` (when library-produced `AsyncSequence` is available): `for await` over payloads, early break removes listener, emitter end ends loop.
