# node:timers and node:timers/promises

## node:timers

```ts
export class Timeout {
    constructor(handle: owned<TimeoutHandle>);
    close(): void;
    refresh(): void;
    ref(): void;
    unref(): void;
    hasRef(): boolean;
    isClosed(): boolean;
}

export class Immediate {
    constructor(handle: owned<ImmediateHandle>);
    close(): void;
    ref(): void;
    unref(): void;
    hasRef(): boolean;
    isClosed(): boolean;
}

export function setTimeout(callback: owned<() => void>, milliseconds: uint32): Timeout;
export function setInterval(callback: owned<() => void>, milliseconds: uint32): Timeout;
export function setImmediate(callback: owned<() => void>): Immediate;
export function clearTimeout(timeout: Timeout): void;
export function clearInterval(timeout: Timeout): void;
export function clearImmediate(immediate: Immediate): void;
```

**Behavior and ownership.** The callback is `owned` and is kept by the timer until it runs once (`setTimeout`/`setImmediate`), repeatedly (`setInterval`), or the timer is cleared. It runs on the program thread with no arguments and must not throw; a thrown error is a native uncaught exception, as in Node, so a program that can fail uses `Task`/`AsyncSequence` or handles the failure in its callback. `Timeout.close()`/`clearTimeout` and `clearInterval` cancel and release the callback; closing is idempotent and `isClosed()` reports it. `refresh()` restarts the timer with the original delay; it fails with `ERR_INVALID_STATE` if the timer is closed. `ref()` keeps the program alive while pending, `unref()` lets the runtime exit without waiting, and `hasRef()` reports the flag. `Immediate` is a separate handle for `setImmediate`; `clearImmediate(immediate)` is the same as `close()`. `milliseconds` is `uint32`; values above 2147483647 fail synchronously with `ERR_OUT_OF_RANGE` before Node rounds them. A zero delay schedules as soon as allowed, not before the current call returns.

**Errors.** Range failures throw synchronously at the call with `ERR_OUT_OF_RANGE`; a closed timer's `refresh()` throws `ERR_INVALID_STATE`. `close`, `ref`, `unref` and clear functions do not throw and are no-ops after close. No task is returned; timer callbacks run outside any caller task, and their errors are not delivered through a `Task`.

**JavaScript implementation and handles.** Node's `setTimeout` returns a `Timeout` platform object and `clearTimeout` accepts it, so the declaration is usable; `src/timers.mjs` is needed only to wrap the callback so that the owned Tsonic callback is released after the final firing and `close` works without exposing native fields and to read timer flags in a typed way. Its operations are `setTimeout(callback, delay, repeat): NativeTimer`, `clear(timer): void`, `refresh(timer): void`, `ref(timer): void`, `unref(timer): void`, `hasRef(timer): boolean`, `isClosed(timer): boolean`. Each public handle holds the native timer only in a private field; no id or native type escapes. `src/timers.rules.json` states `thread: program`, `requires: nothing`, `fails: true` for `setTimeout`/`refresh`, `calls: ["later", "repeated", "overlapping"]` for `setInterval` callbacks (distinct ticks never overlap on the program thread, but repeated calls are later; the callback is documented as not throwing), `accepts: native` for callbacks, `keeps: true`, `reenters: true`. No timer is created at import time.

**Product files.**
```
src/timers.ts
src/timers/promises.ts
src/timers.mjs
src/timers.rules.json
```

**Omissions.** `setTimeout` with extra arguments (`...args`) and callback options (`AbortSignal`): the form has no variadic callback arguments and no `AbortSignal`; capture values in the owned callback or write a small class. Node's `Timeout[Symbol.toPrimitive]` and `_idleTimeout`/`_onTimeout` fields: symbols and platform fields are not exposed. `timers` `promises` callback-style `setTimeout` re-export: the task form is in `node:timers/promises`.

## node:timers/promises

```ts
export class TimerOptions {
    constructor();
    ref: boolean | null;
}

export function setTimeout(milliseconds: uint32): Task<void>;
export function setTimeout(milliseconds: uint32, options: TimerOptions): Task<void>;
export function setImmediate(options: TimerOptions): Task<void>;
export function setImmediate(): Task<void>;
export function setInterval(milliseconds: uint32): AsyncSequence<uint32>;
export function setInterval(milliseconds: uint32, options: TimerOptions): AsyncSequence<uint32>;
export function schedulerWait(milliseconds: uint32): Task<void>;
```

**Behavior.** This is the task form of the same timers; `setTimeout(milliseconds)` is unchanged from `docs/scope.md` except that the `Error` is delivered by the returned `Task`, never thrown at the call, including `ERR_OUT_OF_RANGE` above 2147483647. `setImmediate` resolves on the next turn; `TimerOptions.ref` is a boolean (`false` lets the program exit without waiting, `null` means Node's default `true`). `setInterval` yields a monotonically increasing `uint32` tick count starting at 0, one per tick; each `for await` next waits for the following tick. The `AsyncSequence<uint32>` is produced by a Tsonic async generator in `src/timers/promises.ts` over the bridge's repeated tick wait; the native file never constructs an `AsyncSequence`. Closing the `AsyncSequence` clears the interval and cannot fail; the sequence ends only when closed or when a native wait fails. `schedulerWait` is the shared waiting primitive used by both modules; `scheduler` as a full Node `Scheduler` object with `wait`/`yield` methods is not exposed because its methods are dynamic; `schedulerWait` is its useful operation. All inputs are values; no block is kept by the library except the timer itself. `setInterval` depends on async generators (part 15); if library-produced `AsyncSequence<T>` is unavailable, it is omitted and `setTimeout`/`setImmediate` remain.

**JavaScript implementation.** `src/timers.mjs` supplies the native operations `wait(delay, ref)`, `waitImmediate(ref)`, `intervalWait(delay, ref)` (one tick at a time) and `clearInterval(handle)` because the Node declarations return `Promise`/`AsyncIterator<T>` with options including `signal` and do not describe the typed one-tick wait. Public wrappers declare `Task<void>`; native waits return Promises, and completion crosses the common JavaScript backend Task/Promise boundary per the shared design. `setInterval` is a Tsonic async generator in `src/timers/promises.ts` calling `intervalWait` in a loop and clearing the native timer in cleanup; no native object crosses the public signature. `src/timers.rules.json` records the same thread/requires/keeps/calls facts; closing the interval sequence clears the native timer. No work runs at import time.

**Omissions.** `setInterval` payload `value` generic argument (Node yields arbitrary values): the form yields the tick count only, because a generic value could be a non-copyable owner; wrap your own value. `AbortSignal` in `TimerOptions`: no abort signal type; close the returned task/sequence or use `node:timers` `Timeout.close`. `scheduler` object and `scheduler.yield()`: omitted as above; `schedulerWait` covers waiting. `setTimeout` concurrency with `ref: false` and process exit: behavior follows Node's event loop and is not fixed across platforms except that `unref` does not keep the program alive.

**Tests** (`contract/cases/timers/`): `timeout-task`, `timeout-range`, `immediate-task`, `timeout-ref-unref`, `timeout-close-refresh`, `interval-sequence-ticks`, `interval-break-clears`, `timer-options-ref-false`, `callback-timeout-basic`, `callback-interval-clear`, `callback-error-native` (documented uncaught behavior). Case paths use the product names above (`contract/cases/timers/` for both modules, with promises cases prefixed `promises-`).


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/timers-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
