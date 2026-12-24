import type {
    Server as NodeServer,
    TLSSocket as NodeTLSSocket
} from "tls";
import {
    NativePort, NativeStream, StreamReader, adoptNative, closeNative, endNative, writeNative
} from "./internal/stream";
import { EventSubscription } from "./events";
import type {
    ReadableSource, WritableSink, StreamStage, StreamCompletion
} from "./stream/contracts";
import { AddressInfo } from "./net";
import { checkPort } from "./net/addresses";
import { isIP } from "./net/ip";
import { SecureContextHandle, ServerHandle, TLSSocketHandle } from "./internal/tls-handles";
import {
    ConnectOptions, PeerCertificate, SecureContextOptions, ServerOptions,
    validateConnectOptions, validateSecureContextOptions, validateServerOptions, validateTicketKeys
} from "./tls/options";
import { addressInfoOf, tlsSocketValues } from "./tls/support";

export {
    ConnectOptions, PeerCertificate, SecureContextOptions, ServerOptions
} from "./tls/options";

export declare class SecureContext implements ImplicitlyCopyable {
    constructor(handle: owned<SecureContextHandle>);
}

declare function createServerNode(
    key: string | null, cert: string | null, pfx: string | uint8[] | null,
    ca: string | null, passphrase: string | null, requestCert: boolean | null,
    rejectUnauthorized: boolean | null, minVersion: string | null, maxVersion: string | null,
    ciphers: string | null, sigalgs: string | null, ecdhCurve: string | null,
    secureProtocol: string | null, ticketKeys: uint8[] | null, alpnProtocols: string[] | null,
    sniCallback: owned<((servername: string) => SecureContext | null) | null>,
    alpnCallback: owned<((servername: string, protocols: string[]) => string | null) | null>
): NodeServer;
declare function connectNode(
    host: string, port: uint32, servername: string | null, ca: string | null,
    cert: string | null, key: string | null, pfx: string | uint8[] | null,
    passphrase: string | null, ciphers: string | null, sigalgs: string | null,
    ecdhCurve: string | null, secureProtocol: string | null, rejectUnauthorized: boolean | null,
    minVersion: string | null, maxVersion: string | null, alpnProtocols: string[] | null
): NodeTLSSocket;
declare function createSecureContextNode(
    key: string | null, cert: string | null, pfx: string | uint8[] | null,
    ca: string | null, passphrase: string | null, ciphers: string | null,
    sigalgs: string | null, ecdhCurve: string | null, secureProtocol: string | null,
    minVersion: string | null, maxVersion: string | null
): SecureContextHandle;
declare function waitSecureConnect(socket: NodeTLSSocket): Task<void>;
declare function setSecureContextNode(
    server: NodeServer,
    key: string | null, cert: string | null, pfx: string | uint8[] | null,
    ca: string | null, passphrase: string | null, ciphers: string | null,
    sigalgs: string | null, ecdhCurve: string | null, secureProtocol: string | null,
    minVersion: string | null, maxVersion: string | null
): void;
declare function setTicketKeysNode(server: NodeServer, keys: Slice<uint8>): void;
declare function getTicketKeysNode(server: NodeServer): uint8[];
type CertificateFields = {
    subject: string, issuer: string, subjectAltName: string,
    validFrom: string, validTo: string, fingerprint256: string
};
declare function peerCertificate(socket: NodeTLSSocket): CertificateFields | null;
declare function socketCipherName(socket: NodeTLSSocket): string | null;
declare function socketProtocol(socket: NodeTLSSocket): string | null;
declare function socketAlpnProtocol(socket: NodeTLSSocket): string | null;
declare function socketServername(socket: NodeTLSSocket): string | null;
declare function socketAuthorized(socket: NodeTLSSocket): boolean | null;
declare function setServernameNative(socket: NodeTLSSocket, name: string): void;
declare function checkServerIdentityNative(
    hostname: string, subject: string, issuer: string, subjectAltName: string,
    validFrom: string, validTo: string, fingerprint256: string
): string | null;
declare function defaultMinVersion(): string;
declare function defaultMaxVersion(): string;
declare function getCiphersNative(): string[];
declare function guardServer(server: NodeServer): void;
declare function guardSecureConnections(server: NodeServer): void;
declare function tlsStream(socket: NodeTLSSocket): NativeStream;
declare function waitListening(server: NodeServer): Task<void>;
declare function closeServer(server: NodeServer): Task<void>;
declare function getConnectionsNative(server: NodeServer): Task<uint32>;
declare function serverAddressText(server: NodeServer): string | null;
declare function serverAddressFamily(server: NodeServer): string | null;
declare function serverAddressPort(server: NodeServer): uint32 | null;
declare function socketRemoteText(socket: NodeTLSSocket): string | null;
declare function socketRemoteFamily(socket: NodeTLSSocket): string | null;
declare function socketRemotePort(socket: NodeTLSSocket): uint32 | null;
declare function socketLocalText(socket: NodeTLSSocket): string | null;
declare function socketLocalFamily(socket: NodeTLSSocket): string | null;
declare function socketLocalPort(socket: NodeTLSSocket): uint32 | null;
declare function socketIsConnected(socket: NodeTLSSocket): boolean;
declare function socketIsDestroyed(socket: NodeTLSSocket): boolean;
declare function socketBytesRead(socket: NodeTLSSocket): float64;
declare function socketBytesWritten(socket: NodeTLSSocket): float64;
declare function finishedSocket(socket: NodeTLSSocket): Task<void>;
declare function onSecureConnection(server: NodeServer, sink: owned<(socket: NodeTLSSocket) => void>): origins<() => void, sink>;
declare function onServerListening(server: NodeServer, sink: owned<() => void>): origins<() => void, sink>;
declare function onServerError(server: NodeServer, sink: owned<(error: Error) => void>): origins<() => void, sink>;
declare function onServerClose(server: NodeServer, sink: owned<() => void>): origins<() => void, sink>;
declare function onSecureConnect(socket: NodeTLSSocket, sink: owned<() => void>): origins<() => void, sink>;
declare function onSocketTimeout(socket: NodeTLSSocket, sink: owned<() => void>): origins<() => void, sink>;
declare function onSocketDrain(socket: NodeTLSSocket, sink: owned<() => void>): origins<() => void, sink>;
declare function onSocketError(socket: NodeTLSSocket, sink: owned<(error: Error) => void>): origins<() => void, sink>;
declare function onSocketClose(socket: NodeTLSSocket, sink: owned<(hadError: boolean) => void>): origins<() => void, sink>;
import { observeTask } from "./internal/transport";
declare function emitServerError(server: NodeServer, error: Error): void;
declare function emitSocketError(socket: NodeTLSSocket, error: Error): void;
declare function destroySocket(socket: NodeTLSSocket): void;

export class Server {
    private readonly handle: ServerHandle;

    constructor(handle: owned<ServerHandle>) {
        this.handle = move(handle);
        const native = this.handle.native();
        guardServer(native);
        guardSecureConnections(native);
    }

    listen(port: uint32, host: string): Task<AddressInfo> {
        checkPort(port);
        return this.listenTcp(port, host);
    }

    listen(port: uint32): Task<AddressInfo> {
        checkPort(port);
        return this.listenTcp(port, null);
    }

    address(): AddressInfo | null { return serverAddressOf(this.handle.native()); }
    close(): Task<void> { return this.closeTask(); }

    async getConnections(): Task<uint32> {
        const native = this.handle.native();
        const count = await getConnectionsNative(native);
        return count;
    }

    setSecureContext(options: ServerOptions): void {
        validateServerOptions(options);
        const native = this.handle.native();
        setSecureContextNode(
            native,
            options.key, options.cert, options.pfx, options.ca, options.passphrase,
            options.ciphers, options.sigalgs, options.ecdhCurve, options.secureProtocol,
            options.minVersion, options.maxVersion
        );
    }

    setTicketKeys(keys: Slice<uint8>): void {
        validateTicketKeys(keys);
        setTicketKeysNode(this.handle.native(), keys);
    }

    getTicketKeys(): uint8[] { return getTicketKeysNode(this.handle.native()); }

    onSecureConnection(
        handler: owned<(socket: owned<TLSSocket>) => Task<void>>
    ): origins<EventSubscription, handler> {
        const sink = secureConnectionSink(this.handle.native(), move(handler));
        const remove = onSecureConnection(this.handle.native(), move(sink));
        return new EventSubscription(move(remove));
    }

    onListening(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onServerListening(this.handle.native(), move(callback));
        return new EventSubscription(move(remove));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onServerError(this.handle.native(), move(callback));
        return new EventSubscription(move(remove));
    }

    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onServerClose(this.handle.native(), move(callback));
        return new EventSubscription(move(remove));
    }

    private async listenTcp(port: uint32, host: string | null): Task<AddressInfo> {
        const handle = this.handle;
        if (handle.wasListened() && !handle.wasClosed()) {
            throw new Error("ERR_SERVER_ALREADY_LISTEN: Listen method has been called more than once without closing");
        }
        const native = handle.native();
        if (host === null) native.listen(float64(port));
        else native.listen(float64(port), host);
        await waitListening(native);
        handle.markListening();
        const info = serverAddressOf(native);
        if (info === null) throw new Error("ERR_SERVER_NOT_RUNNING: The server has no address");
        return move(info);
    }

    private async closeTask(): Task<void> {
        const handle = this.handle;
        if (handle.wasClosed()) return;
        if (!handle.wasListened()) throw new Error("ERR_SERVER_NOT_RUNNING: Server is not running");
        await closeServer(handle.native());
        handle.markClosed();
    }
}

export class TLSSocket implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    private readonly handle: TLSSocketHandle;
    private readonly port: NativePort;
    private readonly reader: StreamReader;

    constructor(handle: owned<TLSSocketHandle>) {
        this.handle = move(handle);
        const port = adoptNative(tlsStream(this.handle.native()), true);
        this.port = copy(port);
        this.reader = new StreamReader(move(port));
    }

    read(): Task<uint8[] | null> { return this.reader.read(); }

    async readText(): Task<string | null> {
        const handle = this.handle;
        const chunk = await this.reader.read();
        if (chunk === null) {
            const tail = handle.decodeEnd();
            if (tail.isEmpty) return null;
            return tail;
        }
        return handle.decodeWrite(chunk);
    }

    write(data: owned<uint8[]>): Task<void> { return writeNative(this.port, move(data)); }
    write(data: string): Task<void> { const bytes = data.toBytes(); return writeNative(this.port, move(bytes)); }
    end(): Task<void> { return endNative(this.port); }

    async end(data: string): Task<void> {
        const bytes = data.toBytes();
        const port = copy(this.port);
        await writeNative(port, move(bytes));
        await endNative(port);
    }

    async end(data: owned<uint8[]>): Task<void> {
        const port = copy(this.port);
        await writeNative(port, move(data));
        await endNative(port);
    }

    close(): void { closeNative(this.port); }
    pause(): void { this.reader.pause(); }
    resume(): void { this.reader.resume(); }

    setNoDelay(noDelay: boolean): void { this.handle.native().setNoDelay(noDelay); }
    setKeepAlive(enable: boolean, initialDelay: uint32): void {
        this.handle.native().setKeepAlive(enable, float64(initialDelay));
    }
    setTimeout(milliseconds: uint32): void {
        this.handle.native().setTimeout(float64(milliseconds));
    }

    isConnected(): boolean { return socketIsConnected(this.handle.native()); }
    isDestroyed(): boolean { return socketIsDestroyed(this.handle.native()); }
    authorized(): boolean | null { return socketAuthorized(this.handle.native()); }
    getProtocol(): string | null { return socketProtocol(this.handle.native()); }
    getCipherName(): string | null { return socketCipherName(this.handle.native()); }
    getAlpnProtocol(): string | null { return socketAlpnProtocol(this.handle.native()); }

    getPeerCertificate(): PeerCertificate | null {
        const native = this.handle.native();
        const cert = peerCertificate(native);
        if (cert === null) return null;
        return new PeerCertificate(
            cert.subject, cert.issuer, cert.subjectAltName,
            cert.validFrom, cert.validTo, cert.fingerprint256
        );
    }

    getServername(): string | null { return socketServername(this.handle.native()); }

    setServername(name: string): void { setServernameNative(this.handle.native(), name); }

    remoteAddress(): AddressInfo | null {
        const native = this.handle.native();
        return addressInfoOf(socketRemoteText(native), socketRemoteFamily(native), socketRemotePort(native));
    }

    localAddress(): AddressInfo | null {
        const native = this.handle.native();
        return addressInfoOf(socketLocalText(native), socketLocalFamily(native), socketLocalPort(native));
    }

    bytesRead(): int64 { return int64(socketBytesRead(this.handle.native())); }
    bytesWritten(): int64 { return int64(socketBytesWritten(this.handle.native())); }

    onSecureConnect(handler: owned<() => Task<void>>): origins<EventSubscription, handler> {
        const sink = tlsTaskSink(this.handle.native(), move(handler));
        const remove = onSecureConnect(this.handle.native(), move(sink));
        return new EventSubscription(move(remove));
    }

    onTimeout(handler: owned<() => Task<void>>): origins<EventSubscription, handler> {
        const sink = tlsTaskSink(this.handle.native(), move(handler));
        const remove = onSocketTimeout(this.handle.native(), move(sink));
        return new EventSubscription(move(remove));
    }

    onDrain(handler: owned<() => Task<void>>): origins<EventSubscription, handler> {
        const sink = tlsTaskSink(this.handle.native(), move(handler));
        const remove = onSocketDrain(this.handle.native(), move(sink));
        return new EventSubscription(move(remove));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSocketError(this.handle.native(), move(callback));
        return new EventSubscription(move(remove));
    }

    onClose(handler: owned<(hadError: boolean) => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSocketClose(this.handle.native(), move(callback));
        return new EventSubscription(move(remove));
    }

    values(): AsyncSequence<uint8[]> {
        return tlsSocketValues(copy(this.port), copy(this.reader));
    }

    finished(): Task<void> { return finishedSocket(this.handle.native()); }
}

class ConnectGuard {
    private readonly handle: TLSSocketHandle;
    private armed: boolean;

    constructor(handle: owned<TLSSocketHandle>) {
        this.handle = move(handle);
        this.armed = true;
    }

    disarm(this: mut<ConnectGuard>): void { this.armed = false; }

    @drop
    release(this: mut<ConnectGuard>): void {
        if (this.armed) destroySocket(this.handle.native());
    }
}

export function createServer(
    options: owned<ServerOptions>,
    secureConnectionListener: owned<(socket: owned<TLSSocket>) => Task<void>>
): Server {
    const server = buildServer(move(options));
    server.onSecureConnection(move(secureConnectionListener));
    return move(server);
}

export function createServer(options: owned<ServerOptions>): Server {
    return buildServer(move(options));
}

export function connect(options: ConnectOptions): Task<TLSSocket> {
    validateConnectOptions(options);
    return connectOptionsTask(options);
}

export function connect(port: uint32, host: string): Task<TLSSocket> {
    checkPort(port);
    let options = new ConnectOptions(host, port);
    options.servername = isIP(host) === 0 ? host : null;
    return connectOptionsTask(options);
}

export function createSecureContext(options: SecureContextOptions): SecureContext {
    validateSecureContextOptions(options);
    const native = createSecureContextNode(
        options.key, options.cert, options.pfx, options.ca, options.passphrase,
        options.ciphers, options.sigalgs, options.ecdhCurve, options.secureProtocol,
        options.minVersion, options.maxVersion
    );
    return new SecureContext(native);
}

export function DEFAULT_MIN_VERSION(): string { return defaultMinVersion(); }
export function DEFAULT_MAX_VERSION(): string { return defaultMaxVersion(); }
export function getCiphers(): string[] { return getCiphersNative(); }

export function checkServerIdentity(hostname: string, certificate: PeerCertificate): Error | null {
    const text = checkServerIdentityNative(
        hostname, certificate.subject, certificate.issuer, certificate.subjectAltName,
        certificate.validFrom, certificate.validTo, certificate.fingerprint256
    );
    if (text === null) return null;
    return new Error(text);
}

function buildServer(options: owned<ServerOptions>): Server {
    validateServerOptions(options);
    const select = replace(options.sniCallback, null);
    const negotiate = replace(options.alpnCallback, null);
    const native = createServerNode(
        options.key, options.cert, options.pfx, options.ca, options.passphrase,
        options.requestCert, options.rejectUnauthorized, options.minVersion, options.maxVersion,
        options.ciphers, options.sigalgs, options.ecdhCurve, options.secureProtocol,
        options.ticketKeys, options.alpnProtocols, move(select), move(negotiate)
    );
    return new Server(new ServerHandle(native));
}

async function connectOptionsTask(options: ConnectOptions): Task<TLSSocket> {
    const native = connectNode(
        options.host, options.port, options.servername, options.ca, options.cert,
        options.key, options.pfx, options.passphrase, options.ciphers, options.sigalgs,
        options.ecdhCurve, options.secureProtocol, options.rejectUnauthorized,
        options.minVersion, options.maxVersion, options.alpnProtocols
    );
    let guard = new ConnectGuard(new TLSSocketHandle(native));
    try {
        await waitSecureConnect(native);
    } catch (error) {
        guard.disarm();
        destroySocket(native);
        throw move(error);
    }
    guard.disarm();
    return new TLSSocket(new TLSSocketHandle(native));
}

function reportServerFailure(server: NodeServer, socket: NodeTLSSocket, error: Error): void {
    try {
        emitServerError(server, error);
    } finally {
        destroySocket(socket);
    }
}

function reportSocketFailure(socket: NodeTLSSocket, error: Error): void {
    try {
        emitSocketError(socket, error);
    } finally {
        destroySocket(socket);
    }
}

function secureConnectionSink(
    server: NodeServer,
    handler: owned<(socket: owned<TLSSocket>) => Task<void>>
): origins<(socket: NodeTLSSocket) => void, handler> {
    const capturedServer = server;
    const callback = move(handler);
    return move((raw: NodeTLSSocket) => {
        const accepted = new TLSSocket(new TLSSocketHandle(raw));
        const failureServer = capturedServer;
        const failureSocket = raw;
        try {
            const task = callback(move(accepted));
            observeTask(
                move(task),
                move((error: Error) => reportServerFailure(failureServer, failureSocket, error))
            );
        } catch (error) {
            reportServerFailure(capturedServer, raw, error);
        }
    });
}

function tlsTaskSink(
    native: NodeTLSSocket,
    handler: owned<() => Task<void>>
): origins<() => void, handler> {
    const captured = native;
    const callback = move(handler);
    return move(() => {
        const failureSocket = captured;
        try {
            const task = callback();
            observeTask(
                move(task),
                move((error: Error) => reportSocketFailure(failureSocket, error))
            );
        } catch (error) {
            reportSocketFailure(captured, error);
        }
    });
}

function serverAddressOf(native: NodeServer): AddressInfo | null {
    return addressInfoOf(serverAddressText(native), serverAddressFamily(native), serverAddressPort(native));
}
