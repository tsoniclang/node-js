import { EventSubscription } from "../events";
import { Headers, HeaderSnapshot } from "../http/headers";
import type {
    ReadableSource,
    StreamCompletion,
    StreamStage,
    WritableSink
} from "../stream/contracts";
import {
    NativePort,
    NativeStream,
    StreamReader,
    adoptNative,
    closeNative,
    endNative,
    writeNative
} from "../internal/stream";
import { StreamPlatform } from "../internal/http2-handles";
import { StringDecoder } from "../string_decoder";
import { Wake } from "../internal/wake";
import { chooseError, wakeAll } from "../stream/state";
import { snapshotResponseHeaders, snapshotTrailerHeaders } from "./headers";
import { StreamResponseState } from "./state";

declare function http2Stream(stream: StreamPlatform): NativeStream;
declare function respond(stream: StreamPlatform, names: string[], values: string[][], endStream: boolean, waitForTrailers: boolean | null): void;
declare function additionalHeaders(stream: StreamPlatform, names: string[], values: string[][]): void;
declare function sendTrailers(stream: StreamPlatform, names: string[], values: string[][]): void;
declare function closeStreamWithCode(stream: StreamPlatform, code: uint32): void;
declare function setStreamTimeout(stream: StreamPlatform, milliseconds: uint32): void;
declare function streamId(stream: StreamPlatform): uint32;
declare function streamClosed(stream: StreamPlatform): boolean;
declare function streamDestroyed(stream: StreamPlatform): boolean;
declare function finishedStream(stream: StreamPlatform): Task<void>;
declare function onStreamResponse(stream: StreamPlatform, sink: owned<(headers: owned<HeaderSnapshot>) => void>): origins<() => void, sink>;
declare function onStreamTrailers(stream: StreamPlatform, sink: owned<(headers: owned<HeaderSnapshot>) => void>): origins<() => void, sink>;
declare function onStreamWantTrailers(stream: StreamPlatform, sink: owned<() => void>): origins<() => void, sink>;
declare function onStreamTimeout(stream: StreamPlatform, sink: owned<() => void>): origins<() => void, sink>;
declare function onStreamError(stream: StreamPlatform, sink: owned<(error: Error) => void>): origins<() => void, sink>;
declare function onStreamClose(stream: StreamPlatform, sink: owned<() => void>): origins<() => void, sink>;

export function headersFromNative(native: HeaderSnapshot): Headers {
    let result = new Headers();
    for (let i: uint32 = 0; i < native.names.count; i += 1) {
        result.setValues(native.names[i], native.values[i]);
    }
    return move(result);
}

function submitTrailers(native: StreamPlatform, headers: Headers): void {
    const snapshot = snapshotTrailerHeaders(headers);
    sendTrailers(native, snapshot.names, snapshot.values);
}

function subscribeTrailers(
    native: StreamPlatform,
    handler: owned<(headers: owned<Headers>) => void>
): origins<EventSubscription, handler> {
    const callback = move(handler);
    const sink = move((nativeHeaders: owned<HeaderSnapshot>): void => {
        const headers = headersFromNative(nativeHeaders);
        callback(move(headers));
    });
    const remove = onStreamTrailers(native, move(sink));
    return new EventSubscription(move(remove));
}

function subscribeWantTrailers(
    native: StreamPlatform,
    handler: owned<() => void>
): origins<EventSubscription, handler> {
    const callback = move(handler);
    const remove = onStreamWantTrailers(native, move(callback));
    return new EventSubscription(move(remove));
}

function subscribeTimeout(
    native: StreamPlatform,
    handler: owned<() => void>
): origins<EventSubscription, handler> {
    const callback = move(handler);
    const remove = onStreamTimeout(native, move(callback));
    return new EventSubscription(move(remove));
}

function subscribeError(
    native: StreamPlatform,
    handler: owned<(error: Error) => void>
): origins<EventSubscription, handler> {
    const callback = move(handler);
    const remove = onStreamError(native, move(callback));
    return new EventSubscription(move(remove));
}

function subscribeClose(
    native: StreamPlatform,
    handler: owned<() => void>
): origins<EventSubscription, handler> {
    const callback = move(handler);
    const remove = onStreamClose(native, move(callback));
    return new EventSubscription(move(remove));
}

async function* streamValues(
    port: owned<NativePort>,
    reader: owned<StreamReader>
): AsyncSequence<uint8[]> {
    let complete = false;
    try {
        while (true) {
            const chunk = await reader.read();
            if (chunk === null) {
                complete = true;
                return;
            }
            yield move(chunk);
        }
    } finally {
        if (!complete) {
            closeNative(port);
        }
    }
}

function deliverResponse(state: Shared<Mutex<StreamResponseState>>, nativeHeaders: owned<HeaderSnapshot>): void {
    let wakes: Wake[] = [];
    {
        using guard = state.value.lock();
        if (guard.value.failure === null && guard.value.headers === null) {
            guard.value.headers = move(nativeHeaders);
            wakes = guard.value.waiters.drain();
        }
    }
    wakeAll(move(wakes));
}

function failResponseHeaders(state: Shared<Mutex<StreamResponseState>>, message: string): void {
    let wakes: Wake[] = [];
    {
        using guard = state.value.lock();
        if (guard.value.headers === null) {
            guard.value.failure = chooseError(guard.value.failure, message);
            wakes = guard.value.waiters.drain();
        }
    }
    wakeAll(move(wakes));
}

class Http2StreamCore {
    private readonly native: StreamPlatform;
    private readonly port: NativePort;
    private readonly reader: StreamReader;
    private readonly decoder: Shared<Mutex<StringDecoder>>;

    constructor(native: StreamPlatform) {
        this.native = native;
        const port = adoptNative(http2Stream(native), true);
        this.port = copy(port);
        this.reader = new StreamReader(move(port));
        this.decoder = new Shared<Mutex<StringDecoder>>(new Mutex<StringDecoder>(new StringDecoder()));
    }

    read(): Task<uint8[] | null> { return this.reader.read(); }

    async readText(): Task<string | null> {
        const reader = copy(this.reader);
        const decoder = copy(this.decoder);
        const chunk = await reader.read();
        if (chunk === null) {
            let tail = "";
            {
                using guard = decoder.value.lock();
                tail = guard.value.end();
            }
            if (tail.isEmpty) {
                return null;
            }
            return tail;
        }
        let text = "";
        {
            using guard = decoder.value.lock();
            text = guard.value.write(chunk);
        }
        return text;
    }

    write(data: owned<uint8[]>): Task<void> { return writeNative(this.port, move(data)); }

    writeText(data: string): Task<void> {
        const bytes = data.toBytes();
        return writeNative(this.port, move(bytes));
    }

    end(): Task<void> { return endNative(this.port); }

    async endText(data: string): Task<void> {
        const port = copy(this.port);
        const bytes = data.toBytes();
        await writeNative(port, move(bytes));
        await endNative(port);
    }

    async endBytes(data: owned<uint8[]>): Task<void> {
        const port = copy(this.port);
        await writeNative(port, move(data));
        await endNative(port);
    }

    close(): void { closeNative(this.port); }

    closeWithCode(code: uint32): void {
        try {
            closeStreamWithCode(this.native, code);
        } finally {
            closeNative(this.port);
        }
    }

    id(): uint32 { return streamId(this.native); }
    closed(): boolean { return streamClosed(this.native); }
    destroyed(): boolean { return streamDestroyed(this.native); }
    setTimeout(milliseconds: uint32): void { setStreamTimeout(this.native, milliseconds); }

    values(): AsyncSequence<uint8[]> {
        return streamValues(copy(this.port), copy(this.reader));
    }

    finished(): Task<void> { return finishedStream(this.native); }
}

export class ServerHttp2Stream implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    private readonly handle: StreamPlatform;
    private readonly core: Http2StreamCore;

    constructor(handle: owned<StreamPlatform>) {
        this.handle = move(handle);
        this.core = new Http2StreamCore(this.handle);
    }

    respond(headers: Headers, endStream: boolean, waitForTrailers: boolean): void {
        const snapshot = snapshotResponseHeaders(headers);
        respond(this.handle, snapshot.names, snapshot.values, endStream, waitForTrailers);
    }

    respond(headers: Headers, endStream: boolean): void {
        const snapshot = snapshotResponseHeaders(headers);
        respond(this.handle, snapshot.names, snapshot.values, endStream, null);
    }

    respond(headers: Headers): void {
        const snapshot = snapshotResponseHeaders(headers);
        respond(this.handle, snapshot.names, snapshot.values, false, null);
    }

    additionalHeaders(headers: Headers): void {
        const snapshot = snapshotResponseHeaders(headers);
        additionalHeaders(this.handle, snapshot.names, snapshot.values);
    }

    sendTrailers(headers: Headers): void {
        submitTrailers(this.handle, headers);
    }

    onWantTrailers(handler: owned<() => void>): origins<EventSubscription, handler> {
        return subscribeWantTrailers(this.handle, move(handler));
    }

    read(): Task<uint8[] | null> { return this.core.read(); }
    readText(): Task<string | null> { return this.core.readText(); }
    write(data: owned<uint8[]>): Task<void> { return this.core.write(move(data)); }
    write(data: string): Task<void> { return this.core.writeText(data); }
    end(): Task<void> { return this.core.end(); }
    end(data: string): Task<void> { return this.core.endText(data); }
    end(data: owned<uint8[]>): Task<void> { return this.core.endBytes(move(data)); }
    close(): void { this.core.close(); }
    closeWithCode(code: uint32): void { this.core.closeWithCode(code); }
    id(): uint32 { return this.core.id(); }
    closed(): boolean { return this.core.closed(); }
    destroyed(): boolean { return this.core.destroyed(); }
    setTimeout(milliseconds: uint32): void { this.core.setTimeout(milliseconds); }

    onTrailers(handler: owned<(headers: owned<Headers>) => void>): origins<EventSubscription, handler> {
        return subscribeTrailers(this.handle, move(handler));
    }

    onTimeout(handler: owned<() => void>): origins<EventSubscription, handler> {
        return subscribeTimeout(this.handle, move(handler));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        return subscribeError(this.handle, move(handler));
    }

    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        return subscribeClose(this.handle, move(handler));
    }

    values(): AsyncSequence<uint8[]> { return this.core.values(); }
    finished(): Task<void> { return this.core.finished(); }
}

export class ClientHttp2Stream implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    private readonly handle: StreamPlatform;
    private readonly core: Http2StreamCore;
    private readonly response: Shared<Mutex<StreamResponseState>>;

    constructor(handle: owned<StreamPlatform>) {
        this.handle = move(handle);
        const native = this.handle;
        this.core = new Http2StreamCore(native);
        this.response = new Shared<Mutex<StreamResponseState>>(
            new Mutex<StreamResponseState>(new StreamResponseState())
        );
        const arrived = copy(this.response);
        onStreamResponse(native, move((nativeHeaders: owned<HeaderSnapshot>): void => {
            deliverResponse(copy(arrived), move(nativeHeaders));
        }));
        const failed = copy(this.response);
        onStreamError(native, move((error: Error): void => {
            failResponseHeaders(copy(failed), copy(error.message));
        }));
        const closed = copy(this.response);
        onStreamClose(native, move((): void => {
            failResponseHeaders(copy(closed), "ERR_STREAM_PREMATURE_CLOSE: Premature close");
        }));
    }

    async responseHeaders(): Task<Headers> {
        const state = copy(this.response);
        while (true) {
            let wake: Wake | null = null;
            let id: uint64 = 0;
            let failure: string | null = null;
            let headers: Headers | null = null;
            {
                using guard = state.value.lock();
                const storedFailure = guard.value.failure;
                if (guard.value.headers !== null) {
                    headers = headersFromNative(guard.value.headers);
                } else if (storedFailure !== null) {
                    failure = copy(storedFailure);
                } else {
                    const ticket = guard.value.waiters.add();
                    wake = copy(ticket.wake);
                    id = ticket.id;
                }
            }
            if (headers !== null) {
                return move(headers);
            }
            if (failure !== null) {
                throw new Error(move(failure));
            }
            const pendingWake = move(wake);
            if (pendingWake !== null) {
                try {
                    await pendingWake.wait();
                } finally {
                    using guard = state.value.lock();
                    guard.value.waiters.remove(id);
                }
            }
        }
    }

    sendTrailers(headers: Headers): void {
        submitTrailers(this.handle, headers);
    }

    onWantTrailers(handler: owned<() => void>): origins<EventSubscription, handler> {
        return subscribeWantTrailers(this.handle, move(handler));
    }

    read(): Task<uint8[] | null> { return this.core.read(); }
    readText(): Task<string | null> { return this.core.readText(); }
    write(data: owned<uint8[]>): Task<void> { return this.core.write(move(data)); }
    write(data: string): Task<void> { return this.core.writeText(data); }
    end(): Task<void> { return this.core.end(); }
    end(data: string): Task<void> { return this.core.endText(data); }
    end(data: owned<uint8[]>): Task<void> { return this.core.endBytes(move(data)); }
    close(): void { this.core.close(); }
    closeWithCode(code: uint32): void { this.core.closeWithCode(code); }
    id(): uint32 { return this.core.id(); }
    closed(): boolean { return this.core.closed(); }
    destroyed(): boolean { return this.core.destroyed(); }
    setTimeout(milliseconds: uint32): void { this.core.setTimeout(milliseconds); }

    onTrailers(handler: owned<(headers: owned<Headers>) => void>): origins<EventSubscription, handler> {
        return subscribeTrailers(this.handle, move(handler));
    }

    onTimeout(handler: owned<() => void>): origins<EventSubscription, handler> {
        return subscribeTimeout(this.handle, move(handler));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        return subscribeError(this.handle, move(handler));
    }

    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        return subscribeClose(this.handle, move(handler));
    }

    values(): AsyncSequence<uint8[]> { return this.core.values(); }
    finished(): Task<void> { return this.core.finished(); }
}
