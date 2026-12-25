declare class CancelHandle implements ImplicitlyCopyable {
}

declare class IntervalHandle implements ImplicitlyCopyable {
}

declare function createCancel(): CancelHandle;
declare function cancel(handle: CancelHandle): void;
declare function wait(delay: uint32, ref: boolean, stop: CancelHandle): Task<void>;
declare function waitImmediate(ref: boolean, stop: CancelHandle): Task<void>;
export declare function startInterval(delay: uint32, ref: boolean): IntervalHandle;
export declare function intervalWait(handle: IntervalHandle): Task<void>;
export declare function clearInterval(handle: IntervalHandle): void;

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

export async function timeoutWait(milliseconds: uint32, ref: boolean): Task<void> {
    const guard = new CancelGuard(createCancel());
    await wait(milliseconds, ref, guard.handle);
}

export async function immediateWait(ref: boolean): Task<void> {
    const guard = new CancelGuard(createCancel());
    await waitImmediate(ref, guard.handle);
}
