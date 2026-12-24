import { Readable } from "../stream/readable";
import { Writable } from "../stream/writable";
import { Duplex } from "../stream/duplex";
import { Transform } from "../stream/transform";
import { ReadableSource, WritableSink } from "../stream/contracts";

declare class NativeStream implements ImplicitlyCopyable {
}

declare class NativePort implements ImplicitlyCopyable {
}

export { NativeStream, NativePort };

declare function hostAdopt(native: NativeStream, owns: boolean): NativePort;
declare function hostTake(port: NativePort): uint8[] | null;
declare function hostEnded(port: NativePort): boolean;
declare function hostWait(port: NativePort): Task<void>;
declare function hostDetach(port: NativePort): void;
declare function hostPause(port: NativePort, paused: boolean): void;
declare function hostWrite(port: NativePort, data: owned<uint8[]>): Task<void>;
declare function hostEnd(port: NativePort): Task<void>;
declare function hostClose(port: NativePort): void;

export function adoptNative(native: NativeStream, owns: boolean): NativePort {
    return hostAdopt(native, owns);
}

// The platform reports readiness only. A closed task must never pull the next chunk.
export class StreamReader implements Copyable {
    private readonly port: NativePort;
    private readonly busy: Shared<Atomic<boolean>>;

    constructor(port: NativePort) {
        this.port = port;
        this.busy = new Shared<Atomic<boolean>>(new Atomic<boolean>(false));
    }

    async read(): Task<uint8[] | null> {
        const port = this.port;
        const busy = copy(this.busy);
        if (busy.value.load()) throw new Error("ERR_STREAM_BUSY: A read is already pending");
        busy.value.store(true);
        try {
            while (true) {
                const data = hostTake(port);
                if (data !== null) return move(data);
                if (hostEnded(port)) return null;
                await hostWait(port);
            }
        } finally {
            hostDetach(port);
            busy.value.store(false);
        }
    }

    pause(): void { hostPause(this.port, true); }
    resume(): void { hostPause(this.port, false); }
}

export function writeNative(port: NativePort, data: owned<uint8[]>): Task<void> {
    return hostWrite(port, move(data));
}

export function endNative(port: NativePort): Task<void> {
    return hostEnd(port);
}

export function closeNative(port: NativePort): void {
    hostClose(port);
}

export function readableFromNative(native: NativeStream): Readable {
    return new Readable(new NativeReadableSource(adoptNative(native, true)));
}

export function readableFromBorrowedNative(native: NativeStream): Readable {
    return new Readable(new NativeReadableSource(adoptNative(native, false)));
}

export function writableFromNative(native: NativeStream): Writable {
    return new Writable(new NativeWritableSink(adoptNative(native, true)));
}

export function writableFromBorrowedNative(native: NativeStream): Writable {
    return new Writable(new NativeWritableSink(adoptNative(native, false)));
}

export function duplexFromNative(native: NativeStream): Duplex {
    const port = adoptNative(native, true);
    return new Duplex(new NativeReadableSource(port), new NativeWritableSink(port));
}

export function duplexFromBorrowedNative(native: NativeStream): Duplex {
    const port = adoptNative(native, false);
    return new Duplex(new NativeReadableSource(port), new NativeWritableSink(port));
}

export function transformFromNative(native: NativeStream): Transform {
    return new Transform(duplexFromNative(native));
}

export class NativeReadableSource implements ReadableSource {
    private readonly reader: StreamReader;
    private readonly port: NativePort;

    constructor(port: owned<NativePort>) {
        this.reader = new StreamReader(port);
        this.port = move(port);
    }

    read(): Task<uint8[] | null> {
        return this.reader.read();
    }

    close(): void {
        closeNative(this.port);
    }
}

export class NativeWritableSink implements WritableSink {
    private readonly port: NativePort;

    constructor(port: owned<NativePort>) {
        this.port = move(port);
    }

    write(data: owned<uint8[]>): Task<void> {
        return writeNative(this.port, move(data));
    }

    end(): Task<void> {
        return endNative(this.port);
    }

    close(): void {
        closeNative(this.port);
    }
}
