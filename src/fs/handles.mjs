import { statRecord } from "./from-node.mjs";
import { coded } from "../events/transport.mjs";
import {
    close as nodeClose,
    closeSync as nodeCloseSync,
    fstat as nodeFstat,
    fsync as nodeFsync,
    ftruncate as nodeFtruncate,
    open as nodeOpen,
    openSync as nodeOpenSync,
    read as nodeRead,
    readSync as nodeReadSync,
    write as nodeWrite,
    writeSync as nodeWriteSync
} from "fs";

function closedError() {
    return new Error("EBADF: The file handle is closed");
}

function nodePosition(position) {
    return position === null ? null : Number(position);
}

function closeDescriptor(fd) {
    try {
        nodeCloseSync(fd);
    } catch (_) {}
}

export class FileOpenGuard {
    #cancelled = false;
    #disarmed = false;
    #handle = null;

    constructor() {}

    static create() {
        return new FileOpenGuard();
    }

    open(path, flags, hasMode, mode) {
        return new Promise((resolve, reject) => {
            let settled = false;
            const done = (error, fd) => {
                if (settled) return;
                settled = true;
                if (error !== null && error !== undefined) {
                    reject(coded(error));
                    return;
                }
                if (this.#cancelled || this.#disarmed) {
                    closeDescriptor(fd);
                    reject(new Error("ERR_TASK_CLOSED: The open operation was closed"));
                    return;
                }
                const handle = new FileHandleHandle(fd);
                this.#handle = handle;
                resolve(handle);
            };
            try {
                if (hasMode) nodeOpen(path, flags, mode, done);
                else nodeOpen(path, flags, done);
            } catch (error) {
                done(error, null);
            }
        });
    }

    disarm() {
        this.#disarmed = true;
        this.#handle = null;
    }

    cancel() {
        if (this.#cancelled || this.#disarmed) return;
        this.#cancelled = true;
        const handle = this.#handle;
        this.#handle = null;
        if (handle !== null) {
            handle.closeQuietly();
        }
    }
}

export class FileHandleHandle {
    #fd;
    #closed = false;
    #pending = 0;
    #closing = null;

    constructor(fd) {
        this.#fd = fd;
    }

    static open(path, flags, hasMode, mode) {
        try {
            return new FileHandleHandle(nodeOpenSync(path, flags, hasMode ? mode : undefined));
        } catch (error) {
            throw coded(error);
        }
    }

    isClosed() {
        return this.#closed;
    }

    read(position, buffer) {
        const fd = this.#ensureOpen();
        if (buffer.length === 0) return 0;
        return nodeReadSync(fd, buffer, 0, buffer.length, nodePosition(position));
    }

    async readAsync(position, length) {
        const fd = this.#ensureOpen();
        if (length === 0) return new Uint8Array(0);
        const buffer = new Uint8Array(length);
        const at = nodePosition(position);
        return await this.#track(done => {
            nodeRead(fd, buffer, 0, length, at, (error, bytesRead) => {
                if (error !== null && error !== undefined) done(false, error);
                else done(true, buffer.subarray(0, bytesRead));
            });
        });
    }

    write(data, position) {
        const fd = this.#ensureOpen();
        if (data.length === 0) return 0;
        return nodeWriteSync(fd, data, 0, data.length, nodePosition(position));
    }

    async writeAsync(data, position) {
        const fd = this.#ensureOpen();
        if (data.length === 0) return 0;
        const at = nodePosition(position);
        return await this.#track(done => {
            nodeWrite(fd, data, 0, data.length, at, (error, written) => {
                if (error !== null && error !== undefined) done(false, error);
                else done(true, written);
            });
        });
    }

    writeText(data, position) {
        const fd = this.#ensureOpen();
        if (data.length === 0) return 0;
        return nodeWriteSync(fd, data, nodePosition(position), "utf8");
    }

    async writeTextAsync(data, position) {
        const fd = this.#ensureOpen();
        if (data.length === 0) return 0;
        const at = nodePosition(position);
        return await this.#track(done => {
            nodeWrite(fd, data, at, "utf8", (error, written) => {
                if (error !== null && error !== undefined) done(false, error);
                else done(true, written);
            });
        });
    }

    async statAsync() {
        const fd = this.#ensureOpen();
        return await this.#track(done => {
            nodeFstat(fd, (error, found) => {
                if (error !== null && error !== undefined) done(false, error);
                else done(true, statRecord(found));
            });
        });
    }

    async truncateAsync(length) {
        const fd = this.#ensureOpen();
        const size = Number(length);
        return await this.#track(done => {
            nodeFtruncate(fd, size, error => {
                if (error !== null && error !== undefined) done(false, error);
                else done(true, undefined);
            });
        });
    }

    async syncAsync() {
        const fd = this.#ensureOpen();
        return await this.#track(done => {
            nodeFsync(fd, error => {
                if (error !== null && error !== undefined) done(false, error);
                else done(true, undefined);
            });
        });
    }

    closeSync() {
        if (this.#closed) return;
        this.#closed = true;
        if (this.#pending === 0) nodeCloseSync(this.#fd);
    }

    closeAsync() {
        if (this.#closing !== null) return this.#closing.promise;
        if (this.#closed && this.#pending === 0) return Promise.resolve();
        this.#closed = true;
        this.#closing = Promise.withResolvers();
        if (this.#pending === 0) this.#finishClose();
        return this.#closing.promise;
    }

    closeQuietly() {
        try { this.closeSync(); } catch {}
    }

    #ensureOpen() {
        if (this.#closed) throw closedError();
        return this.#fd;
    }

    #track(start) {
        this.#pending += 1;
        return new Promise((resolve, reject) => {
            let settled = false;
            const done = (ok, value) => {
                if (settled) return;
                settled = true;
                this.#pending -= 1;
                if (ok) resolve(value);
                else reject(coded(value));
                if (this.#closed && this.#pending === 0) this.#finishClose();
            };
            try {
                start(done);
            } catch (error) {
                done(false, error);
            }
        });
    }

    // The last operation closes the descriptor, also when its task was dropped.
    #finishClose() {
        const closing = this.#closing;
        if (closing === null) {
            closeDescriptor(this.#fd);
            return;
        }
        try {
            nodeClose(this.#fd, error => {
                if (error) closing.reject(coded(error));
                else closing.resolve();
            });
        } catch (error) {
            closing.reject(coded(error));
        }
    }
}
