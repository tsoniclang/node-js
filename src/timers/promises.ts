import { checkTimeoutRange } from "../internal/timers-handles";
import type { CancelHandle, IntervalHandle } from "../internal/timers-handles";

declare function createCancel(): CancelHandle;
declare function cancel(handle: CancelHandle): void;
declare function wait(delay: uint32, ref: boolean, stop: CancelHandle): Task<void>;
declare function waitImmediate(ref: boolean, stop: CancelHandle): Task<void>;
declare function startInterval(delay: uint32, ref: boolean): IntervalHandle;
declare function intervalWait(handle: IntervalHandle): Task<void>;
declare function clearInterval(handle: IntervalHandle): void;

export class TimerOptions {
    ref: boolean | null;

    constructor() {
        this.ref = null;
    }
}

class CancelGuard {
    readonly handle: CancelHandle;

    constructor(handle: owned<CancelHandle>) {
        this.handle = move(handle);
    }

    @drop
    release(this: mut<CancelGuard>): void {
        cancel(this.handle);
    }
}

async function timeoutWait(milliseconds: uint32, ref: boolean): Task<void> {
    checkTimeoutRange(milliseconds);
    const guard = new CancelGuard(createCancel());
    await wait(milliseconds, ref, guard.handle);
}

async function immediateWait(ref: boolean): Task<void> {
    const guard = new CancelGuard(createCancel());
    await waitImmediate(ref, guard.handle);
}

async function* intervalTicks(milliseconds: owned<uint32>, ref: owned<boolean>): AsyncSequence<uint32> {
    const handle = startInterval(milliseconds, ref);
    try {
        let tick: uint32 = 0;
        while (true) {
            await intervalWait(handle);
            yield tick;
            tick += 1;
        }
    } finally {
        clearInterval(handle);
    }
}

export function setImmediate(options: TimerOptions): Task<void> {
    const ref = options.ref ?? true;
    return immediateWait(ref);
}

export function setImmediate(): Task<void> {
    return immediateWait(true);
}

export function setInterval(milliseconds: uint32, options: TimerOptions): AsyncSequence<uint32> {
    checkTimeoutRange(milliseconds);
    const ref = options.ref ?? true;
    return intervalTicks(milliseconds, ref);
}

export function setInterval(milliseconds: uint32): AsyncSequence<uint32> {
    checkTimeoutRange(milliseconds);
    return intervalTicks(milliseconds, true);
}

export function setTimeout(milliseconds: uint32, options: TimerOptions): Task<void> {
    const ref = options.ref ?? true;
    return timeoutWait(milliseconds, ref);
}

export function setTimeout(milliseconds: uint32): Task<void> {
    return timeoutWait(milliseconds, true);
}

export function schedulerWait(milliseconds: uint32): Task<void> {
    return timeoutWait(milliseconds, true);
}
