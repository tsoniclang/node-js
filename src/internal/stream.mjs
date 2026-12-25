function normalizeError(error) {
    if (error === null || error === undefined) {
        return new Error("ERR_STREAM_PREMATURE_CLOSE: Premature close");
    }
    const message = typeof error === "string"
        ? error
        : (error.message !== undefined ? String(error.message) : String(error));
    const code = error !== null && typeof error === "object" && typeof error.code === "string"
        ? error.code
        : "";
    if (code.length > 0 && !message.startsWith(`${code}:`)) {
        return new Error(`${code}: ${message}`);
    }
    return new Error(message);
}

function prematureClose() {
    return new Error("ERR_STREAM_PREMATURE_CLOSE: Premature close");
}

function ownedBytes(chunk) {
    if (chunk instanceof Uint8Array) {
        const out = new Uint8Array(chunk.byteLength);
        out.set(chunk);
        return out;
    }
    if (ArrayBuffer.isView(chunk)) {
        const view = new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
        const out = new Uint8Array(view.byteLength);
        out.set(view);
        return out;
    }
    throw new Error("ERR_INVALID_ARG_TYPE: The stream produced a non-byte chunk");
}

export class NativeStream {
}

export class NativePort {
    constructor(stream, owns) {
        this.stream = stream;
        this.owns = owns;
        this.error = stream !== null && typeof stream === "object" && stream.errored
            ? normalizeError(stream.errored)
            : null;
        this.closed = false;
        this.pending = new Set();
        this.paused = false;
        this.ready = null;
        this.onError = error => {
            if (this.error === null) {
                this.error = normalizeError(error);
            }
        };
        if (stream !== null && typeof stream === "object" && typeof stream.on === "function") {
            stream.on("error", this.onError);
        }
    }

    cancelPending(error) {
        if (this.pending.size === 0) {
            return;
        }
        const current = Array.from(this.pending);
        this.pending.clear();
        for (const cancel of current) {
            cancel(error);
        }
    }

    removeErrorListener() {
        const stream = this.stream;
        if (stream !== null && typeof stream === "object" && typeof stream.removeListener === "function") {
            stream.removeListener("error", this.onError);
        }
    }
}

export function hostAdopt(stream, owns) {
    return new NativePort(stream, owns);
}

export function hostTake(port) {
    const stream = port.stream;
    if (port.error) throw port.error;
    if (stream.errored) throw normalizeError(stream.errored);
    if (port.closed || (stream.destroyed && !stream.readableEnded)) throw prematureClose();
    if (port.paused) return null;
    const chunk = stream.read();
    return chunk === null ? null : ownedBytes(chunk);
}

export function hostEnded(port) {
    return port.stream.readableEnded;
}

export function hostPause(port, paused) {
    port.paused = paused;
    if (!paused) hostDetach(port);
}

export function hostDetach(port) {
    if (port.ready) port.ready();
}

export function hostWait(port) {
    const stream = port.stream;
    return new Promise(resolve => {
        const ready = () => {
            if (port.ready !== ready) return;
            port.ready = null;
            port.pending.delete(ready);
            stream.off("readable", ready);
            stream.off("end", ready);
            stream.off("error", ready);
            stream.off("close", ready);
            resolve();
        };
        port.ready = ready;
        port.pending.add(ready);
        if (!port.paused) stream.on("readable", ready);
        stream.on("end", ready);
        stream.on("error", ready);
        stream.on("close", ready);
        if (port.closed || port.error || stream.errored || stream.readableEnded || stream.destroyed ||
            (!port.paused && stream.readableLength > 0)) ready();
    });
}

export function hostWrite(port, data) {
    return new Promise((resolve, reject) => {
        if (port.closed) {
            reject(port.error !== null ? port.error : prematureClose());
            return;
        }
        if (port.error !== null) {
            reject(port.error);
            return;
        }
        const stream = port.stream;
        if (stream.destroyed) {
            reject(port.error !== null ? port.error : prematureClose());
            return;
        }
        if (stream.writableEnded) {
            reject(new Error("ERR_STREAM_WRITE_AFTER_END: Write after end"));
            return;
        }
        let settled = false;
        let held = data;
        const cleanup = () => {
            stream.removeListener("error", onError);
            stream.removeListener("close", onClose);
            port.pending.delete(cancel);
        };
        const finish = (error) => {
            if (settled) {
                return;
            }
            settled = true;
            held = null;
            cleanup();
            if (error !== null && error !== undefined) {
                reject(normalizeError(error));
            } else {
                resolve();
            }
        };
        const fail = error => finish(error);
        const cancel = error => finish(error);
        const onError = error => fail(port.error !== null ? port.error : error);
        const onClose = () => {
            if (settled) {
                return;
            }
            if (stream.writableFinished) {
                finish(null);
                return;
            }
            fail(port.error !== null ? port.error : prematureClose());
        };
        const callback = error => {
            if (error !== null && error !== undefined) {
                fail(error);
            } else {
                finish(null);
            }
        };
        port.pending.add(cancel);
        stream.on("error", onError);
        stream.on("close", onClose);
        try {
            stream.write(held, callback);
        } catch (error) {
            fail(error);
        }
    });
}

export function hostEnd(port) {
    return new Promise((resolve, reject) => {
        if (port.closed) {
            reject(port.error !== null ? port.error : prematureClose());
            return;
        }
        if (port.error !== null) {
            reject(port.error);
            return;
        }
        const stream = port.stream;
        if (stream.writableFinished) {
            resolve();
            return;
        }
        if (stream.destroyed) {
            reject(prematureClose());
            return;
        }
        let settled = false;
        const cleanup = () => {
            stream.removeListener("error", onError);
            stream.removeListener("close", onClose);
            port.pending.delete(cancel);
        };
        const finish = (error) => {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            if (error !== null && error !== undefined) {
                reject(normalizeError(error));
            } else {
                resolve();
            }
        };
        const fail = error => finish(error);
        const cancel = error => finish(error);
        const onError = error => fail(port.error !== null ? port.error : error);
        const onClose = () => {
            if (settled) {
                return;
            }
            if (stream.writableFinished) {
                finish(null);
                return;
            }
            fail(port.error !== null ? port.error : prematureClose());
        };
        const callback = error => {
            if (error !== null && error !== undefined) {
                fail(error);
            } else {
                finish(null);
            }
        };
        port.pending.add(cancel);
        stream.on("error", onError);
        stream.on("close", onClose);
        try {
            stream.end(callback);
        } catch (error) {
            fail(error);
        }
    });
}

export function hostClose(port) {
    if (port.closed) {
        return;
    }
    port.closed = true;
    const error = port.error !== null ? port.error : prematureClose();
    port.cancelPending(error);
    try {
        if (port.owns && port.stream !== null && typeof port.stream === "object" && typeof port.stream.destroy === "function") {
            try {
                port.stream.destroy();
            } catch (caught) {
                if (port.error === null) {
                    port.error = normalizeError(caught);
                }
            }
        }
    } finally {
        port.removeErrorListener();
    }
}
