import { observeTask } from "./internal/transport";
import { Buffer } from "./buffer";
import type { Socket as NodeDgramSocket } from "dgram";
import { AddressInfo, checkPort } from "./net/addresses";
import { EventSubscription } from "./events";
import { SocketHandle } from "./internal/dgram-handles";
import { Wake } from "./internal/wake";
import {
    RemoteInfo,
    SocketOptions,
    SocketStatus
} from "./dgram/state";

export { RemoteInfo, SocketOptions } from "./dgram/state";

declare function createSocketNative(
    family: string,
    reuseAddr: boolean | null,
    ipv6Only: boolean | null,
    recvBufferSize: uint32 | null,
    sendBufferSize: uint32 | null
): NodeDgramSocket;
declare function waitListening(socket: NodeDgramSocket): Task<void>;
declare function closeSocket(socket: NodeDgramSocket): Task<void>;
declare function sendNative(
    socket: NodeDgramSocket,
    message: owned<uint8[]>,
    port: uint32 | null,
    address: string | null
): Task<uint32>;
declare function connectNative(socket: NodeDgramSocket, port: uint32, address: string | null): Task<void>;
declare function disconnectNative(socket: NodeDgramSocket): void;
declare function addressText(socket: NodeDgramSocket): string;
declare function addressFamily(socket: NodeDgramSocket): string;
declare function addressPort(socket: NodeDgramSocket): uint32;
declare function remoteAddressText(socket: NodeDgramSocket): string | null;
declare function remoteAddressFamily(socket: NodeDgramSocket): string | null;
declare function remoteAddressPort(socket: NodeDgramSocket): uint32 | null;
declare function onMessageNative(
    socket: NodeDgramSocket,
    sink: owned<(message: Slice<uint8>, address: string, family: string, port: uint32, size: uint32) => void>
): origins<() => void, sink>;
declare function onConnectNative(
    socket: NodeDgramSocket,
    sink: owned<() => void>
): origins<() => void, sink>;
declare function onListeningNative(
    socket: NodeDgramSocket,
    sink: owned<() => void>
): origins<() => void, sink>;
declare function onErrorNative(
    socket: NodeDgramSocket,
    sink: owned<(error: Error) => void>
): origins<() => void, sink>;
declare function onCloseNative(
    socket: NodeDgramSocket,
    sink: owned<() => void>
): origins<() => void, sink>;
declare function guardSocket(socket: NodeDgramSocket): void;
declare function emitSocketError(socket: NodeDgramSocket, error: Error): void;
export class Socket {
    private readonly socket: NodeDgramSocket;
    private readonly state: Shared<Mutex<SocketStatus>>;
    private readonly sendWake: Wake;

    constructor(handle: owned<SocketHandle>) {
        this.socket = handle.socket;
        this.state = new Shared<Mutex<SocketStatus>>(new Mutex<SocketStatus>(new SocketStatus()));
        this.sendWake = new Wake();
        guardSocket(this.socket);
    }

    bind(port: uint32, address: string): Task<void> {
        checkPort(port);
        return this.bindTask(port, address);
    }
    bind(port: uint32): Task<void> {
        checkPort(port);
        return this.bindTask(port, null);
    }
    connect(port: uint32, address: string): Task<void> {
        checkPort(port);
        return this.connectTask(port, address);
    }
    connect(port: uint32): Task<void> {
        checkPort(port);
        return this.connectTask(port, null);
    }
    disconnect(): void {
        const state = copy(this.state);
        let connected = false;
        {
            using guard = state.value.lock();
            connected = guard.value.connected;
        }
        if (!connected) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_CONNECTED: Not connected");
        }
        disconnectNative(this.socket);
        {
            using guard = state.value.lock();
            guard.value.connected = false;
        }
    }
    address(): AddressInfo {
        this.ensureBound();
        const native = this.socket;
        const text = addressText(native);
        const family = addressFamily(native);
        const port = addressPort(native);
        return new AddressInfo(text, family, port);
    }
    remoteAddress(): AddressInfo | null {
        const state = copy(this.state);
        let connected = false;
        {
            using guard = state.value.lock();
            connected = guard.value.connected;
        }
        if (!connected) {
            return null;
        }
        const native = this.socket;
        const text = remoteAddressText(native);
        if (text === null) {
            return null;
        }
        const family = remoteAddressFamily(native);
        const port = remoteAddressPort(native);
        return new AddressInfo(
            text,
            family === null ? "" : family,
            port === null ? 0 : port
        );
    }
    send(message: owned<uint8[]>): Task<uint32> {
        return this.sendBytesTask(move(message), null, null);
    }
    send(message: owned<uint8[]>, port: uint32): Task<uint32> {
        checkPort(port);
        return this.sendBytesTask(move(message), port, null);
    }
    send(message: owned<uint8[]>, port: uint32, address: string): Task<uint32> {
        checkPort(port);
        return this.sendBytesTask(move(message), port, address);
    }
    sendText(message: string): Task<uint32> {
        return this.sendBytesTask(Buffer.from(message), null, null);
    }
    sendText(message: string, port: uint32): Task<uint32> {
        checkPort(port);
        return this.sendBytesTask(Buffer.from(message), port, null);
    }
    sendText(message: string, port: uint32, address: string): Task<uint32> {
        checkPort(port);
        return this.sendBytesTask(Buffer.from(message), port, address);
    }
    close(): Task<void> {
        return this.closeTask();
    }
    isClosed(): boolean {
        const state = copy(this.state);
        let closed = false;
        {
            using guard = state.value.lock();
            closed = guard.value.closed;
        }
        return closed;
    }
    setBroadcast(flag: boolean): void {
        this.ensureBound();
        this.socket.setBroadcast(flag);
    }
    setTTL(ttl: uint32): void {
        if (ttl > 255) {
            throw new Error("ERR_OUT_OF_RANGE: The TTL must be between 0 and 255");
        }
        this.ensureBound();
        this.socket.setTTL(float64(ttl));
    }
    setMulticastTTL(ttl: uint32): void {
        if (ttl > 255) {
            throw new Error("ERR_OUT_OF_RANGE: The TTL must be between 0 and 255");
        }
        this.ensureBound();
        this.socket.setMulticastTTL(float64(ttl));
    }
    setMulticastLoopback(flag: boolean): void {
        this.ensureBound();
        this.socket.setMulticastLoopback(flag);
    }
    addMembership(multicastAddress: string, multicastInterface: string): void {
        this.ensureBound();
        this.socket.addMembership(multicastAddress, multicastInterface);
    }
    addMembership(multicastAddress: string): void {
        this.ensureBound();
        this.socket.addMembership(multicastAddress);
    }
    dropMembership(multicastAddress: string, multicastInterface: string): void {
        this.ensureBound();
        this.socket.dropMembership(multicastAddress, multicastInterface);
    }
    dropMembership(multicastAddress: string): void {
        this.ensureBound();
        this.socket.dropMembership(multicastAddress);
    }
    setRecvBufferSize(size: uint32): void {
        this.ensureBound();
        this.socket.setRecvBufferSize(float64(size));
    }
    getRecvBufferSize(): uint32 {
        this.ensureBound();
        return uint32(this.socket.getRecvBufferSize());
    }
    setSendBufferSize(size: uint32): void {
        this.ensureBound();
        this.socket.setSendBufferSize(float64(size));
    }
    getSendBufferSize(): uint32 {
        this.ensureBound();
        return uint32(this.socket.getSendBufferSize());
    }
    getSendQueueSize(): int64 {
        this.ensureBound();
        return int64(this.socket.getSendQueueSize());
    }
    getSendQueueCount(): uint32 {
        this.ensureBound();
        return uint32(this.socket.getSendQueueCount());
    }
    ref(): void {
        this.socket.ref();
    }
    unref(): void {
        this.socket.unref();
    }
    onMessage(
        handler: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>
    ): origins<EventSubscription, handler> {
        const sink = messageSink(copy(this.state), this.socket, move(handler));
        const remove = onMessageNative(this.socket, move(sink));
        return new EventSubscription(move(remove));
    }
    onConnect(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onConnectNative(this.socket, move(callback));
        return new EventSubscription(move(remove));
    }
    onListening(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onListeningNative(this.socket, move(callback));
        return new EventSubscription(move(remove));
    }
    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onErrorNative(this.socket, move(callback));
        return new EventSubscription(move(remove));
    }
    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onCloseNative(this.socket, move(callback));
        return new EventSubscription(move(remove));
    }
    private ensureBound(): void {
        using guard = this.state.value.lock();
        if (guard.value.closed || !guard.value.bound) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_RUNNING: Not running");
        }
    }
    private async bindTask(
        port: uint32,
        address: string | null
    ): Task<void> {
        const state = copy(this.state);
        const native = this.socket;
        let closed = false;
        let taken = false;
        {
            using guard = state.value.lock();
            closed = guard.value.closed;
            taken = guard.value.bound || guard.value.binding;
            if (!closed && !taken) {
                guard.value.binding = true;
            }
        }
        if (closed) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_RUNNING: Not running");
        }
        if (taken) {
            throw new Error("ERR_SOCKET_ALREADY_BOUND: Socket is already bound");
        }
        try {
            if (address !== null) {
                native.bind(float64(port), address);
            } else {
                native.bind(float64(port));
            }
            await waitListening(native);
            {
                using guard = state.value.lock();
                guard.value.binding = false;
                guard.value.bound = true;
            }
        } catch (error) {
            {
                using guard = state.value.lock();
                guard.value.binding = false;
            }
            throw move(error);
        }
    }
    private async connectTask(port: uint32, address: string | null): Task<void> {
        const state = copy(this.state);
        const native = this.socket;
        let closed = false;
        let busy = false;
        {
            using guard = state.value.lock();
            closed = guard.value.closed;
            busy = guard.value.connected || guard.value.connecting;
            if (!closed && !busy) {
                guard.value.connecting = true;
            }
        }
        if (closed) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_RUNNING: Not running");
        }
        if (busy) {
            throw new Error("ERR_SOCKET_DGRAM_IS_CONNECTED: Socket is already connected");
        }
        try {
            await connectNative(native, port, address);
            {
                using guard = state.value.lock();
                guard.value.connecting = false;
                guard.value.connected = true;
                guard.value.bound = true;
            }
        } catch (error) {
            {
                using guard = state.value.lock();
                guard.value.connecting = false;
            }
            throw move(error);
        }
    }
    private async sendBytesTask(
        message: owned<uint8[]>,
        port: uint32 | null,
        address: string | null
    ): Task<uint32> {
        const state = copy(this.state);
        const native = this.socket;
        const sendWake = copy(this.sendWake);
        let closed = false;
        let connected = false;
        {
            using guard = state.value.lock();
            closed = guard.value.closed;
            connected = guard.value.connected;
            if (!closed && (port === null) === connected) {
                guard.value.pendingSends += 1;
            }
        }
        if (closed) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_RUNNING: Not running");
        }
        if (port !== null && connected) {
            throw new Error("ERR_SOCKET_DGRAM_IS_CONNECTED: Socket is already connected");
        }
        if (port === null && !connected) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_CONNECTED: Not connected");
        }
        try {
            const sent = await sendNative(native, move(message), port, address);
            {
                using guard = state.value.lock();
                guard.value.bound = true;
            }
            return sent;
        } finally {
            {
                using guard = state.value.lock();
                if (guard.value.pendingSends > 0) {
                    guard.value.pendingSends -= 1;
                }
            }
            sendWake.wake();
        }
    }
    private async closeTask(): Task<void> {
        const state = copy(this.state);
        const native = this.socket;
        const sendWake = copy(this.sendWake);
        let already = false;
        {
            using guard = state.value.lock();
            if (guard.value.closed) {
                already = true;
            } else {
                guard.value.closed = true;
                guard.value.connected = false;
            }
        }
        if (already) {
            throw new Error("ERR_SOCKET_DGRAM_NOT_RUNNING: Not running");
        }
        while (true) {
            let pending: uint32 = 0;
            {
                using guard = state.value.lock();
                pending = guard.value.pendingSends;
            }
            if (pending === 0) {
                break;
            }
            await sendWake.wait();
        }
        await closeSocket(native);
    }
}

function messageSink(
    state: Shared<Mutex<SocketStatus>>,
    native: NodeDgramSocket,
    handler: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>
): origins<(message: Slice<uint8>, address: string, family: string, port: uint32, size: uint32) => void, handler> {
    const capturedState = copy(state);
    const capturedNative = native;
    const callback = move(handler);
    return move((message: Slice<uint8>, address: string, family: string, port: uint32, size: uint32): void => {
        let closed = false;
        {
            using guard = capturedState.value.lock();
            closed = guard.value.closed;
        }
        if (closed) {
            return;
        }
        let payload: uint8[] = [];
        payload.reserve(message.count);
        for (let i: uint32 = 0; i < message.count; i += 1) {
            payload.add(message[i]);
        }
        const info = new RemoteInfo(address, family, port, size);
        try {
            const task = callback(move(payload), move(info));
            observeTask(move(task), move((error: Error): void => {
                emitSocketError(capturedNative, error);
            }));
        } catch (error) {
            emitSocketError(capturedNative, error);
        }
    });
}

function createSocketFromOptions(options: SocketOptions): Socket {
    const family = options.family;
    if (family !== "udp4" && family !== "udp6") {
        throw new Error("ERR_INVALID_ARG_VALUE: The family must be udp4 or udp6");
    }
    const native = createSocketNative(
        family,
        options.reuseAddr,
        options.ipv6Only,
        options.recvBufferSize,
        options.sendBufferSize
    );
    return new Socket(new SocketHandle(native));
}

export function createSocket(
    options: SocketOptions,
    messageListener: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>
): Socket {
    const socket = createSocketFromOptions(options);
    socket.onMessage(move(messageListener));
    return move(socket);
}
export function createSocket(options: SocketOptions): Socket {
    return createSocketFromOptions(options);
}
export function createSocket(
    family: string,
    messageListener: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>
): Socket {
    return createSocket(new SocketOptions(family), move(messageListener));
}
export function createSocket(family: string): Socket {
    return createSocket(new SocketOptions(family));
}
