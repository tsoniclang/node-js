import { setTimeout, setImmediate, setInterval } from "node:timers/promises";

export function createCancel() { return new AbortController(); }
export function cancel(stop) { stop.abort(); }

export function wait(delay, ref, stop) {
    return setTimeout(delay, undefined, { ref, signal: stop.signal });
}

export function waitImmediate(ref, stop) {
    return setImmediate(undefined, { ref, signal: stop.signal });
}

export function startInterval(delay, ref) {
    const stop = new AbortController();
    const ticks = setInterval(delay, undefined, { ref, signal: stop.signal });
    return { stop, ticks };
}

export async function intervalWait(handle) {
    await handle.ticks.next();
}

export function clearInterval(handle) {
    handle.stop.abort();
    handle.ticks.return().catch(() => {});
}
