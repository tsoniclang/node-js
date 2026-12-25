// Each wait gets one promise. The Tsonic owner decides which wait to signal
// and coalesces signals that arrive before a wait begins.
export class WakeHandle {
    #pending = Promise.withResolvers();
    wait() { return this.#pending.promise; }
    settle() { this.#pending.resolve(); }
}

export function createWakeHandle() { return new WakeHandle(); }
export function waitFor(handle) { return handle.wait(); }
export function wakeWait(handle) { handle.settle(); }
