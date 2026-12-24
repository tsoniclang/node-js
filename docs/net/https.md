# node:https

HTTP/1.1 over TLS. `Headers`, `IncomingMessage`, `ServerResponse`, `ClientRequest` and `ServerOptions` fields shared in meaning are owned by `node:http`; this module imports those four types from `node:http` and does not redeclare them. `Agent`, `AgentOptions`, `Server`, `ServerOptions` and `RequestOptions` here are owned by `node:https`. `EventSubscription` is from `node:events`, `Duplex` from `node:stream`, `AddressInfo` from `node:net`, `TLSSocket` and `SecureContext` from `node:tls`.

## node:https

Agent and AgentOptions use the node:http contract with a TLS connection pool.

```ts
export class AgentOptions {
    constructor();
    keepAlive: boolean | null;
    keepAliveMsecs: uint32 | null;
    maxSockets: uint32 | null;
    maxTotalSockets: uint32 | null;
    maxFreeSockets: uint32 | null;
    timeout: uint32 | null;
    scheduling: string | null;
    ca: string | null;
    cert: string | null;
    key: string | null;
    passphrase: string | null;
    servername: string | null;
    rejectUnauthorized: boolean | null;
    pfx: string | uint8[] | null;
    ciphers: string | null;
    sigalgs: string | null;
    ecdhCurve: string | null;
}
export class Agent {
    constructor();
    constructor(options: AgentOptions);
    destroy(): void;
}
export function globalAgent(): Agent;

export class ServerOptions {
    constructor();
    constructor(key: string, cert: string);
    key: string | null;
    cert: string | null;
    pfx: string | uint8[] | null;
    ca: string | null;
    passphrase: string | null;
    requestCert: boolean | null;
    rejectUnauthorized: boolean | null;
    minVersion: string | null;
    maxVersion: string | null;
    ciphers: string | null;
    sigalgs: string | null;
    ecdhCurve: string | null;
    secureProtocol: string | null;
    alpnProtocols: string[] | null;
    ticketKeys: uint8[] | null;
    sniCallback: ((servername: string) => SecureContext | null) | null;
    alpnCallback: ((servername: string, protocols: string[]) => string | null) | null;
    keepAliveTimeout: uint32 | null;
    headersTimeout: uint32 | null;
    requestTimeout: uint32 | null;
    maxHeadersCount: uint32 | null;
    maxRequestsPerSocket: uint32 | null;
}

export class RequestOptions {
    agent: Agent | null;
    constructor(hostname: string, port: uint32);
    hostname: string;
    port: uint32;
    path: string | null;
    method: string | null;
    headers: Headers | null;
    timeout: uint32 | null;
    setHost: boolean | null;
    ca: string | null;
    cert: string | null;
    key: string | null;
    pfx: string | uint8[] | null;
    passphrase: string | null;
    ciphers: string | null;
    sigalgs: string | null;
    ecdhCurve: string | null;
    secureProtocol: string | null;
    servername: string | null;
    rejectUnauthorized: boolean | null;
    minVersion: string | null;
    maxVersion: string | null;
    alpnProtocols: string[] | null;
}

export class Server {
    constructor(handle: owned<ServerHandle>);
    listen(port: uint32, host: string): Task<AddressInfo>;
    listen(port: uint32): Task<AddressInfo>;
    address(): AddressInfo | null;
    close(): Task<void>;
    getConnections(): Task<uint32>;
    closeIdleConnections(): void;
    closeAllConnections(): void;
    setSecureContext(options: ServerOptions): void;
    setTicketKeys(keys: Slice<uint8>): void;
    getTicketKeys(): uint8[];
    keepAliveTimeout(): uint32;
    setKeepAliveTimeout(milliseconds: uint32): void;
    headersTimeout(): uint32;
    setHeadersTimeout(milliseconds: uint32): void;
    requestTimeout(): uint32;
    setRequestTimeout(milliseconds: uint32): void;
    timeout(): uint32;
    setTimeout(milliseconds: uint32): void;
    maxHeadersCount(): uint32;
    setMaxHeadersCount(count: uint32): void;
    maxRequestsPerSocket(): uint32;
    setMaxRequestsPerSocket(count: uint32): void;
    onRequest(handler: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): EventSubscription;
    onCheckContinue(handler: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): EventSubscription;
    onCheckExpectation(handler: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): EventSubscription;
    onSecureConnection(handler: owned<(socket: owned<TLSSocket>) => Task<void>>): EventSubscription;
    onUpgrade(handler: owned<(request: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>) => Task<void>>): EventSubscription;
    onConnect(handler: owned<(request: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>) => Task<void>>): EventSubscription;
    onClientError(handler: owned<(error: Error, socket: Duplex) => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onTimeout(handler: owned<(socket: Duplex) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export function METHODS(): string[];
export function STATUS_CODES(): Map<uint32, string>;
export function createServer(options: ServerOptions, requestListener: owned<(request: owned<IncomingMessage>, response: owned<ServerResponse>) => Task<void>>): Server;
export function createServer(options: ServerOptions): Server;

export function request(options: RequestOptions, callback: owned<(response: owned<IncomingMessage>) => Task<void>>): ClientRequest;
export function request(options: RequestOptions): ClientRequest;
export function get(url: string): ClientRequest;
export function get(url: string, callback: owned<(response: owned<IncomingMessage>) => Task<void>>): ClientRequest;
export function request(url: string): ClientRequest;
export function request(url: string, callback: owned<(response: owned<IncomingMessage>) => Task<void>>): ClientRequest;
export function get(options: RequestOptions, callback: owned<(response: owned<IncomingMessage>) => Task<void>>): ClientRequest;
export function get(options: RequestOptions): ClientRequest;
```

`Headers`, `IncomingMessage`, `ServerResponse` and `ClientRequest` are imported from `node:http`. `EventSubscription` from `node:events`; `Duplex` from `node:stream`; `AddressInfo` from `node:net`; `TLSSocket` and `SecureContext` from `node:tls`.

All timeout and delay fields and arguments in this module are milliseconds.

## behavior

- `Agent` and `AgentOptions` follow `node:http`: each `Agent` constructor initializes the whole object (the no-argument constructor starts with null option fields), and `globalAgent()` returns the shared TLS pool handle. `createServer` creates a TLS context from `key`/`cert` or `pfx`, the optional TLS fields and the server timeout fields. The no-argument `ServerOptions` constructor initializes every field with `null` defaults and requires `pfx` or another credential to be set. The `(key, cert)` constructor initializes every field and sets both credentials. Each constructor initializes the whole object. `pfx` bytes and `ticketKeys` bytes are copied at the call. A malformed credential or option throws at the call. `setSecureContext` validates and replaces the context for new handshakes; established sockets keep their original context. `setTicketKeys` accepts exactly 48 copied bytes and `getTicketKeys` returns a copy of the 48 current bytes. `METHODS()` and `STATUS_CODES()` return independent copies. The server is not listening until `listen`; a bind error rejects `listen` and reaches `onError`, with no unhandled rejection if the task is not awaited.
- The TLS handshake runs before HTTP parsing. Handshake failures are reported to `onClientError` and `onError`, never to `onRequest`; the connection is dropped. `onSecureConnection` runs after a successful handshake and before `onRequest`; a failing handler task reports to `onError` and closes the socket.
- Requests, responses, headers, streaming reads/writes, `end()`, `end(text)`, `end(bytes)`, backpressure, abort, close, upgrade/connect, `writeContinue`, `writeEarlyHints`, `flushHeaders`, response and request trailers, `setNoDelay`, `setSocketKeepAlive`, `checkContinue`/`checkExpectation`, `finished()` and `writableEnded()`, and `Server.close()`/`closeAllConnections()` follow `node:http` exactly. `onUpgrade`/`onConnect` receive a `Duplex` owned by the handler, which must close it. Every handler task is started and observed by the wrapper; failures close the associated object and reach `onError`, never becoming unobserved rejections.
- `request` and `get` use the same request/response ownership as `node:http`: `RequestOptions.headers` is copied at the call, response handlers own the response and must read to EOF or close it, and a received response remains available to `response()` and response handlers even with no listener until taken or the request closes. `rejectUnauthorized` defaults to true when `null`; `ca` replaces the trust store; `pfx` bytes are copied before the request task starts.
- `Server.close()` waits for in-flight responses and open TLS sockets; the caller keeps ownership of sockets delivered to `onSecureConnection` and must close them, otherwise `close()` waits.
- `EventSubscription.close()` stops future calls and makes `isClosed()` true; a call in progress finishes.

## errors

Same argument and header errors as `node:http`. TLS configuration errors throw at `createServer`/`request`/`setSecureContext`/`setTicketKeys` with `ERR_INVALID_ARG_TYPE`, `ERR_INVALID_ARG_VALUE` or the TLS parser error. Runtime socket and certificate errors are task failures or events with Node's code at the start: `ECONNREFUSED`, `ECONNRESET`, `ERR_TLS_CERT_ALTNAME_INVALID`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `ERR_STREAM_PREMATURE_CLOSE`, `ERR_HTTP_HEADERS_SENT`, `ERR_SERVER_NOT_RUNNING`.

## omissions

| Name | Reason |
| --- | --- |
| Raw connection handles and Node subclass hooks | the public form has no raw host handle or subclass hooks, as in `node:http`. |
| Mixing HTTP/1 and HTTP/2 on one port | the HTTP/1 and HTTP/2 handler contracts use different stream types and the form has no dynamic compatibility adapter between them; mixed protocol servers are owned by `node:http2`. |

## files and tests

Product paths: `src/https.ts`, `src/https.mjs`, `src/https.rules.json`. Tests under `contract/cases/net/`:

- `https-server-client.ts` / `.out`: trusted self-signed server handles GET text and POST bytes; client reads status, headers and body.
- `https-untrusted.ts` / `.out` (caught code): client without CA fails with a certificate verification error.
- `https-reject-false.ts` / `.out`: `rejectUnauthorized: false` connects; `authorized()` is false.
- `https-server-handshake-error.ts` / `.out`: non-TLS client is rejected on `onClientError`/`onError`; server keeps serving.
- `https-close-waits.ts` / `.out`: `close()` resolves after the in-flight response and refuses new connections.
- `https-close-all.ts` / `.out` (caught code): `closeAllConnections()` fails an in-flight response with premature close.
- `https-timeouts.ts` / `.out`: configured keep-alive, headers and idle timeouts apply.
- `https-invalid-key.ts` / `.out` (caught code): malformed PEM throws at `createServer`.
- `https-handler-error.ts` / `.out`: failing request handler reaches `onError`; a later request succeeds.
- `https-upgrade.ts` / `.out`: upgrade over TLS hands a `Duplex` to the handler; handler echoes bytes and closes it.
- `https-headers-shared.ts` / `.out`: `Headers` and `RequestOptions.headers` behave exactly as in `node:http`.
- `https-pfx.ts` / `.out`: a server created with `pfx` bytes and passphrase accepts a verified client.
- `https-tls-options.ts` / `.out`: `sigalgs`, `ecdhCurve`, `ciphers` and min/max version options configure a handshake; invalid values throw at the call.
- `https-ticket-keys.ts` / `.out` (caught code): `setTicketKeys` with 48 bytes round-trips through `getTicketKeys`; other lengths throw `ERR_INVALID_ARG_VALUE`.
- `https-response-availability.ts` / `.out`: a response awaited after `end` with no listener registered is still available.
- `https-continue.ts` / `.out`: `onCheckContinue` with `writeContinue()` handles Expect 100-continue.
- `https-methods-status.ts` / `.out`: `METHODS()` and `STATUS_CODES()` return independent copies.
- `https-alpn-callback.ts` / `.out`: `alpnCallback` selects an offered protocol and reports it through `getAlpnProtocol()`.

## JavaScript implementation

Use Promises for native waits and observe every asynchronous handler per design section 8. Registration and value access are synchronous.

`src/https.mjs` with `src/https.rules.json`:
- `createAgent(options fields...): native https.Agent` builds the plain options object and calls `new https.Agent`; `createServer(key, cert, pfx, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion, ciphers, sigalgs, ecdhCurve, secureProtocol, alpnProtocols, ticketKeys, sniResolver, alpnResolver, keepAliveTimeout, headersTimeout, requestTimeout, maxHeadersCount, maxRequestsPerSocket): native https.Server` and `request(hostname, port, path, method, timeout, setHost, ca, cert, key, pfx, passphrase, ciphers, sigalgs, ecdhCurve, secureProtocol, servername, rejectUnauthorized, minVersion, maxVersion, alpnProtocols): native https.ClientRequest` build Node's plain options objects (a description cannot pass uncopied plain data) and call `https.createServer`/`https.request`. `get` reuses `request`.
- `onSecureConnection(nativeServer, sink): () => void` attaches the fixed `secureConnection` event with its fixed argument shape and returns a remover.
- Shared header, event and outgoing operations use the typed helpers in `src/http.mjs` (`setOutgoingHeader`, `writeHead`, `writeEarlyHints`, `addTrailers`, header readers, `onRequest`, `onCheckContinue`, `onCheckExpectation`, `onUpgrade`, `onConnect`, `onRequestResponse`, `onRequestError`, server error/listening/close, message/response events) because the native objects and event names are the same HTTP/1 objects.
- `sniResolver` is native glue for Node's SNI callback shape: it calls the wrapper's synchronous resolver and translates the returned `SecureContext` or `null` to Node's native context or no override, without retaining wrapper objects beyond that call. `alpnResolver` adapts Node's ALPN callback shape to the synchronous `(servername, protocols) => string | null` contract and keeps no wrapper value after the call.
- Rules entries fix inputs, `thread: "program"`, `requires: "nothing"`, synchronous failure of the underlying Node call and reentry according to actual listener invocation. Incoming headers are read as copies into `Headers`; no raw Node handle enters the public form.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/https-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
