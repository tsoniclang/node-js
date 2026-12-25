import { keep } from "./kept.mjs";

export function coded(error) {
    if (error !== null && typeof error === "object") {
        const code = error.code;
        const message = typeof error.message === "string" ? error.message : "";
        if (typeof code === "string" && code.length > 0) {
            if (message.startsWith(code + ":")) {
                return error;
            }
            return new Error(code + ": " + message);
        }
        if (typeof error.message === "string") {
            return new Error(message);
        }
    }
    return new Error(String(error));
}

export function premature() {
    return new Error("ERR_STREAM_PREMATURE_CLOSE: Premature close");
}

export function writeFailure(socket, error) {
    if (socket.errored) {
        return coded(socket.errored);
    }
    if (error !== null && typeof error === "object" && error.code === "ERR_STREAM_DESTROYED") {
        return premature();
    }
    return coded(error);
}

export function subscribe(target, event, listener, adapt, last = "close") {
    const kept = keep(listener);
    function invoke(...args) {
        try {
            if (adapt) return adapt(kept, ...args);
            return kept.apply(this, args);
        } finally {
            if (event === last) detach();
        }
    }
    function detach() {
        if (kept.ended) return;
        target.removeListener(event, invoke);
        if (event !== last) target.removeListener(last, detach);
        kept.end();
    }
    try {
        target.on(event, invoke);
        if (event !== last) target.once(last, detach);
        return detach;
    } catch (error) {
        detach();
        throw error;
    }
}

// Each caller selects the outcome and names the listeners to detach.
export function finishOnce(resolve, reject, cleanup) {
    let settled = false;
    return error => {
        if (settled) return;
        settled = true;
        cleanup();
        if (error === undefined) resolve();
        else reject(error);
    };
}

export function observeTask(task, onFailure) {
    // A failure observer has no further failure channel.
    const kept = keep(onFailure, () => {});
    task.then(kept.end, error => {
        try { kept(coded(error)); } catch {}
        finally { kept.end(); }
    });
}
