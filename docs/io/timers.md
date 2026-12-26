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

**Behavior and ownership.** The callback is `owned` and is kept by the timer until it runs once (`setTimeout`/`setImmediate`), repeatedly (`setInterval`), or the timer is cleared. It runs on the program thread with no arguments and must not throw; a thrown error is a native uncaught exception, as in Node, so a program that can fail uses `Task`/`AsyncSequence` or handles the failure in its callback. `Timeout.close()`/`clearTimeout` and `clearInterval` cancel and release the callback; closing is idempotent and `isClosed()` reports it. `refresh()` restarts an active timer with the original delay. A cancelled or completed timer has released its owned callback and cannot restart it. Refresh then has no effect. On JavaScript `ref()` keeps the program alive while pending, `unref()` lets the runtime exit without waiting, and `hasRef()` reports the flag. `Immediate` is a separate handle for `setImmediate`; `clearImmediate(immediate)` is the same as `close()`. `milliseconds` is `uint32`. Node schedules delays above 2147483647 at one millisecond and emits `TimeoutOverflowWarning`. A zero delay schedules as soon as allowed, not before the current call returns.

**Errors.** After close, refresh, ref, unref and repeated closes are harmless. No task is returned; timer callbacks run outside any caller task, and their errors are not delivered through a `Task`.

**JavaScript implementation and handles.** Tsonic checks closed handles. Node receives the original delay. Each native timeout or immediate retains its
callback until it fires or is cleared. The native adapter clears the
single-use handle before delivering the callback. All callbacks run later
on the program thread. Intervals can call the same callback repeatedly.
Scheduling does not call the callback synchronously. Error handling follows
the platform. No timer is created at import.

`src/events/kept.mjs` owns each callback registration. End the
registration on a refused schedule, cancellation, one-shot delivery
or a failed call. Closing inside the callback defers its release until
the last active invocation has returned. Closing an already closed
timer never ends the registration a second time. A release failure
takes the same uncaught error path as an invocation failure. Check both
paths with a native callback and with a moved, releasable capture.

**Product files.**
```
src/timers.ts
src/timers/promises.ts
src/timers/wait.ts
src/timers.mjs
src/timers.rules.json
src/timers/wait.mjs
src/timers/wait.rules.json
src/timers/tokens.ts
src/timers/tokens.rules.json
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

**Behavior.** The returned task delivers errors at `await`. On JavaScript overflow follows the same one-millisecond rule and warning as callback timers. `setImmediate` resolves on the next turn; `TimerOptions.ref` is a boolean (`false` lets the program exit without waiting, `null` means Node's default `true`). `setInterval` yields a monotonically increasing `uint32` tick count starting at 0, one per tick; each `for await` next waits for the following tick. The `AsyncSequence<uint32>` is produced by a Tsonic async generator in `src/timers/promises.ts` over the bridge's repeated tick wait; the native file never constructs an `AsyncSequence`. Closing the `AsyncSequence` clears the interval and cannot fail; the sequence ends only when closed or when a native wait fails. `schedulerWait` uses the same timer wait as `setTimeout`. A full `scheduler` as a Node `Scheduler` object with `wait`/`yield` methods is not exposed because its methods are dynamic; `schedulerWait` is its useful operation. All inputs are values; no block is kept by the library except the timer itself.

**JavaScript implementation.** `src/timers/wait.mjs` calls the Node
promise timers. The private `src/timers/wait.ts` owns the platform waits.
A Tsonic guard holds an AbortController handle for each
one-shot wait and cancels it when the task is dropped. The interval
adapter waits for one native iterator result at a time. The Tsonic
generator owns the tick count and closes the native iterator from its
finally block, aborting a pending wait. Both modules pass each delay directly to Node.
The native Mojo pending value already cancels its own wait, so only the
JavaScript implementation needs a guard. The two callback handle types,
options, overloads and interval generator have a single shared declaration.

**Omissions.** `setInterval` payload `value` generic argument (Node yields arbitrary values): the form yields the tick count only, because a generic value could be a non-copyable owner; wrap your own value. `AbortSignal` in `TimerOptions`: no abort signal type; close the returned task/sequence or use `node:timers` `Timeout.close`. `scheduler` object and `scheduler.yield()`: omitted as above; `schedulerWait` covers waiting. `setTimeout` concurrency with `ref: false` and process exit: behavior follows Node's event loop and is not fixed across platforms except that `unref` does not keep the program alive.

The installed clients in `contract/cases/timers/` are `lifetime.ts`, `handles.ts`,
`cancellation.ts`, `ticks.ts`, `wait.ts` and `task-queue.ts`. The installed JavaScript client `test/platform/numbers.ts` checks overflow and its warning. Exercise immediate and timeout
tasks, ref, unref, close and refresh. Check ticks, early exit, disabled ref,
callback scheduling, interval cancellation and native callback errors.

### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/timers/tokens.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.

Check an immediate closed again after delivery, an interval which stays
live until explicit close and defaults on each promise option object.

The `nested.ts` client starts a timeout inside a timeout, rearms a
function and cancels an interval before starting another. The final timer starts inside a drop hook. The program
waits for its completion.

### Files of timers

- `contract/cases/timers/lifetime.out`, `contract/cases/timers/lifetime.ts`
- `contract/cases/timers/cancellation.out`, `contract/cases/timers/cancellation.ts`
- `contract/cases/timers/handles.out`, `contract/cases/timers/handles.ts`
- `contract/cases/timers/task-queue.out`, `contract/cases/timers/task-queue.ts`
- `contract/cases/timers/ticks.out`, `contract/cases/timers/ticks.ts`
- `contract/cases/timers/wait.out`, `contract/cases/timers/wait.ts`
- `contract/cases/timers/nested.out`, `contract/cases/timers/nested.ts`
- `src/timers.mjs`, `src/timers.rules.json`, `src/timers.ts`
- `src/timers/tokens.rules.json`, `src/timers/tokens.ts`
- `src/timers/promises.ts`
- `src/timers/wait.mjs`, `src/timers/wait.rules.json`, `src/timers/wait.ts`
