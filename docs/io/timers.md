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

**JavaScript implementation and handles.** Tsonic checks delays and
closed-handle operations. Each native timeout or immediate retains its
callback until it fires or is cleared. The native adapter clears the
single-use handle before delivering the callback. All callbacks run later
on the program thread. Intervals can call the same callback repeatedly.
Scheduling does not call the callback synchronously. Error handling follows
the platform. No timer is created at import.

**Product files.**
```
src/timers.ts
src/timers/promises.ts
src/timers.mjs
src/timers.rules.json
src/timers/promises.mjs
src/timers/promises.rules.json
src/timers/handles.ts
src/timers/handles.rules.json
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

**Behavior.** The returned task delivers errors at `await`, including `ERR_OUT_OF_RANGE` for delays above 2147483647. `setImmediate` resolves on the next turn; `TimerOptions.ref` is a boolean (`false` lets the program exit without waiting, `null` means Node's default `true`). `setInterval` yields a monotonically increasing `uint32` tick count starting at 0, one per tick; each `for await` next waits for the following tick. The `AsyncSequence<uint32>` is produced by a Tsonic async generator in `src/timers/promises.ts` over the bridge's repeated tick wait; the native file never constructs an `AsyncSequence`. Closing the `AsyncSequence` clears the interval and cannot fail; the sequence ends only when closed or when a native wait fails. `schedulerWait` uses the same timer wait as `setTimeout`. A full `scheduler` as a Node `Scheduler` object with `wait`/`yield` methods is not exposed because its methods are dynamic; `schedulerWait` is its useful operation. All inputs are values; no block is kept by the library except the timer itself.

**JavaScript implementation.** `src/timers/promises.mjs` calls the Node
promise timers. A Tsonic guard holds an AbortController handle for each
one-shot wait and cancels it when the task is dropped. The interval
adapter waits for one native iterator result at a time. The Tsonic
generator owns the tick count and closes the native iterator from its
finally block, aborting a pending wait. Both modules share the delay check
in `src/timers/handles.ts`.

**Omissions.** `setInterval` payload `value` generic argument (Node yields arbitrary values): the form yields the tick count only, because a generic value could be a non-copyable owner; wrap your own value. `AbortSignal` in `TimerOptions`: no abort signal type; close the returned task/sequence or use `node:timers` `Timeout.close`. `scheduler` object and `scheduler.yield()`: omitted as above; `schedulerWait` covers waiting. `setTimeout` concurrency with `ref: false` and process exit: behavior follows Node's event loop and is not fixed across platforms except that `unref` does not keep the program alive.

The installed clients in `contract/cases/timers/` are `handles.ts`,
`cancellation.ts`, `ticks.ts`, `wait.ts` and `task-queue.ts`. Exercise delay checks, immediate and timeout
tasks, ref, unref, close and refresh. Check ticks, early exit, disabled ref,
callback scheduling, interval cancellation and native callback errors.

### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/timers/handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.

### Files of timers

- `contract/cases/timers/cancellation.out`, `contract/cases/timers/cancellation.ts`
- `contract/cases/timers/handles.out`, `contract/cases/timers/handles.ts`
- `contract/cases/timers/task-queue.out`, `contract/cases/timers/task-queue.ts`
- `contract/cases/timers/ticks.out`, `contract/cases/timers/ticks.ts`
- `contract/cases/timers/wait.out`, `contract/cases/timers/wait.ts`
- `src/timers.mjs`, `src/timers.rules.json`, `src/timers.ts`
- `src/timers/handles.rules.json`, `src/timers/handles.ts`
- `src/timers/promises.mjs`, `src/timers/promises.rules.json`, `src/timers/promises.ts`
