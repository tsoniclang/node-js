import type { ClientRequest as NodeClientRequest, Server as NodeServer } from "http";
import type { TLSSocket as NodeTLSSocket } from "tls";
import {
    METHODS as httpMethods,
    STATUS_CODES as httpStatusCodes,
    IncomingMessage,
    ServerResponse,
    ClientRequest
} from "./http";
import { Server as HttpServer } from "./http/server";
import { snapshotOutgoingHeaders } from "./http/headers";
import { validateTicketKeys } from "./tls/handles";
import { TLSSocket } from "./tls";
import type { SecureContext } from "./tls";
import { EventSubscription } from "./events";
import type { AddressInfo } from "./net";
import type { Duplex } from "./stream";
import { observeTask } from "./events/transport";
import {
    NativeAgent,
    AgentSlot,
    ClientRequestHandle,
    ServerHandle as HttpServerHandle
} from "./http/handles";
import { ServerHandle } from "./https/handles";
import {
    AgentOptions,
    ServerOptions,
    RequestOptions,
    validateHttpsServerOptions
} from "./https/options";
import { secureConnectionSink } from "./https/server";

export { AgentOptions, ServerOptions, RequestOptions } from "./https/options";

declare function createAgent(
    keepAlive: boolean | null,
    keepAliveMsecs: uint32 | null,
    maxSockets: uint32 | null,
    maxTotalSockets: uint32 | null,
    maxFreeSockets: uint32 | null,
    timeout: uint32 | null,
    scheduling: string | null,
    ca: string | null,
    cert: string | null,
    key: string | null,
    passphrase: string | null,
    servername: string | null,
    rejectUnauthorized: boolean | null,
    pfx: string | uint8[] | null,
    ciphers: string | null,
    sigalgs: string | null,
    ecdhCurve: string | null
): NativeAgent;
declare function globalAgentNode(): NativeAgent;
declare function createServerNode(
    key: string | null, cert: string | null, pfx: string | uint8[] | null,
    ca: string | null, passphrase: string | null, requestCert: boolean | null,
    rejectUnauthorized: boolean | null, minVersion: string | null, maxVersion: string | null,
    ciphers: string | null, sigalgs: string | null, ecdhCurve: string | null,
    secureProtocol: string | null, ticketKeys: uint8[] | null, alpnProtocols: string[] | null,
    sniCallback: owned<((servername: string) => SecureContext | null) | null>,
    alpnCallback: owned<((servername: string, protocols: string[]) => string | null) | null>,
    keepAliveTimeout: uint32 | null,
    headersTimeout: uint32 | null,
    requestTimeout: uint32 | null,
    maxHeadersCount: uint32 | null,
    maxRequestsPerSocket: uint32 | null
): NodeServer;
declare function setSecureContextNode(
    server: NodeServer,
    key: string | null,
    cert: string | null,
    pfx: string | uint8[] | null,
    ca: string | null,
    passphrase: string | null,
    ciphers: string | null,
    sigalgs: string | null,
    ecdhCurve: string | null,
    secureProtocol: string | null,
    minVersion: string | null,
    maxVersion: string | null
): void;
declare function setTicketKeysNode(server: NodeServer, keys: Slice<uint8>): void;
declare function getTicketKeysNode(server: NodeServer): uint8[];
declare function getConnectionsNative(server: NodeServer): Task<uint32>;
declare function guardServer(server: NodeServer): void;
declare function onSecureConnection(
    server: NodeServer,
    sink: owned<(socket: NodeTLSSocket) => void>
): origins<() => void, sink>;
declare function requestNode(
    hostname: string,
    port: uint32,
    path: string | null,
    method: string | null,
    timeout: uint32 | null,
    setHost: boolean | null,
    ca: string | null,
    cert: string | null,
    key: string | null,
    pfx: string | uint8[] | null,
    passphrase: string | null,
    ciphers: string | null,
    sigalgs: string | null,
    ecdhCurve: string | null,
    secureProtocol: string | null,
    servername: string | null,
    rejectUnauthorized: boolean | null,
    minVersion: string | null,
    maxVersion: string | null,
    alpnProtocols: string[] | null,
    names: owned<string[]>, values: owned<string[][]>, agent: NativeAgent
): NodeClientRequest;
declare function requestUrlNode(url: string, method: string | null): NodeClientRequest;

export class Agent implements Copyable {
    private readonly nativeAgent: NativeAgent;

    constructor() { this.nativeAgent = pool(new AgentOptions()); }
    constructor(options: AgentOptions) { this.nativeAgent = pool(options); }
    constructor(slot: AgentSlot) { this.nativeAgent = slot.value; }
    select(slot: mut<AgentSlot>): void { slot.value = this.nativeAgent; }

    destroy(): void {
        this.nativeAgent.destroy();
    }
}

function pool(options: AgentOptions): NativeAgent {
    return createAgent(
        options.keepAlive, options.keepAliveMsecs, options.maxSockets, options.maxTotalSockets,
        options.maxFreeSockets, options.timeout, options.scheduling, options.ca, options.cert,
        options.key, options.passphrase, options.servername, options.rejectUnauthorized,
        options.pfx, options.ciphers, options.sigalgs, options.ecdhCurve
    );
}

export function globalAgent(): Agent {
    return new Agent(new AgentSlot(globalAgentNode()));
}

export function METHODS(): string[] {
    return httpMethods();
}

export function STATUS_CODES(): Map<uint32, string> {
    return httpStatusCodes();
}

export class Server {
    private readonly handle: ServerHandle;
    private readonly delegate: HttpServer;

    constructor(handle: owned<ServerHandle>) {
        this.handle = move(handle);
        const native = this.handle.native();
        this.delegate = new HttpServer(new HttpServerHandle(native));
        guardServer(native);
    }

    listen(port: uint32, host: string): Task<AddressInfo> { return this.delegate.listen(port, host); }
    listen(port: uint32): Task<AddressInfo> { return this.delegate.listen(port); }
    address(): AddressInfo | null { return this.delegate.address(); }
    close(): Task<void> { return this.delegate.close(); }
    closed(): Task<void> { return this.delegate.closed(); }

    async getConnections(): Task<uint32> {
        const native = this.handle.native();
        return await getConnectionsNative(native);
    }

    closeIdleConnections(): void { this.delegate.closeIdleConnections(); }
    closeAllConnections(): void { this.delegate.closeAllConnections(); }

    setSecureContext(options: ServerOptions): void {
        validateHttpsServerOptions(options);
        if (options.ticketKeys !== null) validateTicketKeys(options.ticketKeys);
        setSecureContextNode(
            this.handle.native(),
            options.key,
            options.cert,
            options.pfx,
            options.ca,
            options.passphrase,
            options.ciphers,
            options.sigalgs,
            options.ecdhCurve,
            options.secureProtocol,
            options.minVersion,
            options.maxVersion
        );
    }

    setTicketKeys(keys: Slice<uint8>): void {
        validateTicketKeys(keys);
        setTicketKeysNode(this.handle.native(), keys);
    }

    getTicketKeys(): uint8[] { return getTicketKeysNode(this.handle.native()); }

    keepAliveTimeout(): uint32 { return this.delegate.keepAliveTimeout(); }
    setKeepAliveTimeout(milliseconds: uint32): void { this.delegate.setKeepAliveTimeout(milliseconds); }
    headersTimeout(): uint32 { return this.delegate.headersTimeout(); }
    setHeadersTimeout(milliseconds: uint32): void { this.delegate.setHeadersTimeout(milliseconds); }
    requestTimeout(): uint32 { return this.delegate.requestTimeout(); }
    setRequestTimeout(milliseconds: uint32): void { this.delegate.setRequestTimeout(milliseconds); }
    timeout(): uint32 { return this.delegate.timeout(); }
    setTimeout(milliseconds: uint32): void { this.delegate.setTimeout(milliseconds); }
    maxHeadersCount(): uint32 { return this.delegate.maxHeadersCount(); }
    setMaxHeadersCount(count: uint32): void { this.delegate.setMaxHeadersCount(count); }
    maxRequestsPerSocket(): uint32 { return this.delegate.maxRequestsPerSocket(); }
    setMaxRequestsPerSocket(count: uint32): void { this.delegate.setMaxRequestsPerSocket(count); }

    onRequest(handler: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): origins<EventSubscription, handler> {
        return this.delegate.onRequest(move(handler));
    }

    onCheckContinue(handler: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): origins<EventSubscription, handler> {
        return this.delegate.onCheckContinue(move(handler));
    }

    onCheckExpectation(handler: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): origins<EventSubscription, handler> {
        return this.delegate.onCheckExpectation(move(handler));
    }

    onSecureConnection(handler: owned<(socket: owned<TLSSocket>) => Task<void>>): origins<EventSubscription, handler> {
        const native = this.handle.native();
        const sink = secureConnectionSink(native, move(handler));
        const remove = onSecureConnection(native, move(sink));
        return new EventSubscription(move(remove));
    }

    onUpgrade(handler: owned<(request: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>) => Task<void>>): origins<EventSubscription, handler> {
        return this.delegate.onUpgrade(move(handler));
    }

    onConnect(handler: owned<(request: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>) => Task<void>>): origins<EventSubscription, handler> {
        return this.delegate.onConnect(move(handler));
    }

    onClientError(handler: owned<(error: Error, socket: Duplex) => void>): origins<EventSubscription, handler> {
        return this.delegate.onClientError(move(handler));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        return this.delegate.onError(move(handler));
    }

    onListening(handler: owned<() => void>): origins<EventSubscription, handler> {
        return this.delegate.onListening(move(handler));
    }

    onTimeout(handler: owned<(socket: Duplex) => void>): origins<EventSubscription, handler> {
        return this.delegate.onTimeout(move(handler));
    }

    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        return this.delegate.onClose(move(handler));
    }
}

function buildServer(options: owned<ServerOptions>): Server {
    validateHttpsServerOptions(options);
    if (options.ticketKeys !== null) validateTicketKeys(options.ticketKeys);
    const select = replace(options.sniCallback, null);
    const negotiate = replace(options.alpnCallback, null);
    const native = createServerNode(
        options.key, options.cert, options.pfx, options.ca, options.passphrase,
        options.requestCert, options.rejectUnauthorized, options.minVersion, options.maxVersion,
        options.ciphers, options.sigalgs, options.ecdhCurve, options.secureProtocol,
        options.ticketKeys, options.alpnProtocols, move(select), move(negotiate),
        options.keepAliveTimeout,
        options.headersTimeout,
        options.requestTimeout,
        options.maxHeadersCount,
        options.maxRequestsPerSocket
    );
    return new Server(new ServerHandle(native));
}

export function createServer(
    options: owned<ServerOptions>,
    requestListener: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>
): Server {
    const server = buildServer(move(options));
    server.onRequest(move(requestListener));
    return move(server);
}
export function createServer(options: owned<ServerOptions>): Server {
    return buildServer(move(options));
}

function buildRequest(options: RequestOptions, forceGet: boolean): ClientRequest {
    let requestHeaderNames: string[] = [];
    let requestHeaderValues: string[][] = [];
    if (options.headers !== null) {
        const snapshot = snapshotOutgoingHeaders(options.headers);
        const { names, values } = move(snapshot);
        requestHeaderNames = move(names);
        requestHeaderValues = move(values);
    }
    let method = options.method;
    if (forceGet) {
        method = "GET";
    }
    let slot = new AgentSlot(globalAgentNode());
    if (options.agent !== null) options.agent.select(slot);
    const native = requestNode(
        options.hostname,
        options.port,
        options.path,
        method,
        options.timeout,
        options.setHost,
        options.ca,
        options.cert,
        options.key,
        options.pfx,
        options.passphrase,
        options.ciphers,
        options.sigalgs,
        options.ecdhCurve,
        options.secureProtocol,
        options.servername,
        options.rejectUnauthorized,
        options.minVersion,
        options.maxVersion,
        options.alpnProtocols, move(requestHeaderNames), move(requestHeaderValues), slot.value
    );
    return new ClientRequest(new ClientRequestHandle(native));
}

function buildUrlRequest(url: string, method: string | null): ClientRequest {
    const native = requestUrlNode(url, method);
    return new ClientRequest(new ClientRequestHandle(native));
}

function startGetEnd(client: ClientRequest): void {
    const task = client.end();
    observeTask(move(task), move((error: Error) => {}));
}

export function request(
    options: RequestOptions,
    callback: owned<(response: owned<IncomingMessage>) => Task<void>>
): ClientRequest {
    const client = buildRequest(options, false);
    client.onResponse(move(callback));
    return move(client);
}
export function request(options: RequestOptions): ClientRequest {
    return buildRequest(options, false);
}
export function request(
    url: string,
    callback: owned<(response: owned<IncomingMessage>) => Task<void>>
): ClientRequest {
    const client = buildUrlRequest(url, null);
    client.onResponse(move(callback));
    return move(client);
}
export function request(url: string): ClientRequest {
    return buildUrlRequest(url, null);
}

export function get(
    options: RequestOptions,
    callback: owned<(response: owned<IncomingMessage>) => Task<void>>
): ClientRequest {
    const client = buildRequest(options, true);
    client.onResponse(move(callback));
    startGetEnd(client);
    return move(client);
}
export function get(options: RequestOptions): ClientRequest {
    const client = buildRequest(options, true);
    startGetEnd(client);
    return move(client);
}
export function get(
    url: string,
    callback: owned<(response: owned<IncomingMessage>) => Task<void>>
): ClientRequest {
    const client = buildUrlRequest(url, "GET");
    client.onResponse(move(callback));
    startGetEnd(client);
    return move(client);
}
export function get(url: string): ClientRequest {
    const client = buildUrlRequest(url, "GET");
    startGetEnd(client);
    return move(client);
}
