# node:https

HTTP/1.1 over TLS. `Headers`, `IncomingMessage`, `ServerResponse`, `ClientRequest` and `ServerOptions` fields shared in meaning are owned by `node:http`; this module imports those four types from `node:http` and does not redeclare them. `Server`, `ServerOptions` and `RequestOptions` here are owned by `node:https`. `EventSubscription` is from `node:events`, `Duplex` from `node:stream`, `AddressInfo` from `node:net`, `TLSSocket` and `SecureContext` from `node:tls`.

## node:https

Agent and AgentOptions use the node:http contract with a TLS connection pool.

```ts
export class ServerOptions {
    constructor(key: string, cert: string);
    key: string;
    cert: string;
    ca: string | null;
    passphrase: string | null;
    requestCert: boolean | null;
    rejectUnauthorized: boolean | null;
    minVersion: string | null;
    maxVersion: string | null;
    alpnProtocols: string[] | null;
    sniCallback: owned<(servername: string) => SecureContext | null> | null;
    keepAliveTimeoutMs: uint32 | null;
    headersTimeoutMs: uint32 | null;
    requestTimeoutMs: uint32 | null;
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
    timeoutMs: uint32 | null;
    setHost: boolean | null;
    ca: string | null;
    cert: string | null;
    key: string | null;
    passphrase: string | null;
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
    closeIdleConnections(): void;
    closeAllConnections(): void;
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
    onSecureConnection(handler: owned<(socket: owned<TLSSocket>) => Task<void>>): EventSubscription;
    onUpgrade(handler: owned<(request: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>) => Task<void>>): EventSubscription;
    onConnect(handler: owned<(request: owned<IncomingMessage>, socket: owned<Duplex>, head: owned<uint8[]>) => Task<void>>): EventSubscription;
    onClientError(handler: owned<(error: Error, socket: Duplex) => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onTimeout(handler: owned<(socket: Duplex) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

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

## behavior

- `createServer` creates a TLS context from `key`, `cert` and the optional fields. A malformed credential or option throws at the call. The server is not listening until `listen`; a bind error rejects `listen` and reaches `onError`, with no unhandled rejection if the task is not awaited.
- The TLS handshake runs before HTTP parsing. Handshake failures are reported to `onClientError` and `onError`, never to `onRequest`; the connection is dropped. `onSecureConnection` runs after a successful handshake and before `onRequest`; a failing handler task reports to `onError` and closes the socket.
- Requests, responses, headers, streaming reads/writes, `end()`, `end(text)`, `end(bytes)`, backpressure, abort, close, upgrade/connect and `Server.close()`/`closeAllConnections()` follow `node:http` exactly. `onUpgrade`/`onConnect` receive a `Duplex` owned by the handler, which must close it. Every handler task is started and observed by the wrapper; failures close the associated object and reach `onError`, never becoming unobserved rejections.
- `request` and `get` use the same request/response ownership as `node:http`: `RequestOptions.headers` is copied at the call, response handlers own the response and must read to EOF or close it, and `onResponse` with no handler closes the response. `rejectUnauthorized` defaults to true when `null`; `ca` replaces the trust store.
- `Server.close()` waits for in-flight responses and open TLS sockets; the caller keeps ownership of sockets delivered to `onSecureConnection` and must close them, otherwise `close()` waits.
- `EventSubscription.close()` stops future calls and makes `isClosed()` true; a call in progress finishes.

## errors

Same argument and header errors as `node:http`. TLS configuration errors throw at `createServer`/`request` with `ERR_INVALID_ARG_TYPE`/`ERR_INVALID_ARG_VALUE` or the TLS parser error. Runtime socket and certificate errors are task failures or events with Node's code at the start: `ECONNREFUSED`, `ECONNRESET`, `ERR_TLS_CERT_ALTNAME_INVALID`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `ERR_STREAM_PREMATURE_CLOSE`, `ERR_HTTP_HEADERS_SENT`, `ERR_SERVER_NOT_RUNNING`.

## omissions

| Name | Reason |
| --- | --- |
| `pfx` and low-level TLS tuning | PEM key/cert/CA with min/max version and ALPN cover ordinary use; PKCS#12 parsing and cipher tuning are omitted for the same reason as in `node:tls`. |
| HTTP/2 and `allowHTTP1` | HTTP/2 has `node:http2`; mixing protocols on one port is a separate server configuration. |
| `globalAgent` and custom agents | default agent behavior is used internally, as in `node:http`. |
| URL string overloads | use `RequestOptions`; URL parsing belongs to `js:globals`. |
| `onCheckContinue`/`onCheckExpectation` | Node's automatic Expect handling remains; overriding it is outside ordinary use. |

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

## JavaScript implementation

Use Promises for native waits and observe every asynchronous handler per design section 8. Registration and value access are synchronous.

`src/https.mjs` with `src/https.rules.json`:
- `createServer(key, cert, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion, alpnProtocols, sniResolver): native https.Server` and `request(hostname, port, path, method, timeoutMs, setHost, ca, cert, key, passphrase, servername, rejectUnauthorized, minVersion, maxVersion, alpnProtocols): native https.ClientRequest` build Node's plain options objects (a description cannot pass uncopied plain data) and call `https.createServer`/`https.request`. `get` reuses `request`.
- `onSecureConnection(nativeServer, sink): () => void` attaches the fixed `secureConnection` event with its fixed argument shape and returns a remover.
- Shared header, event and outgoing operations use the typed helpers in `src/http.mjs` (`setOutgoingHeader`, `writeHead`, header readers, `onRequest`, `onUpgrade`, `onConnect`, `onRequestResponse`, `onRequestError`, server error/listening/close, message/response events) because the native objects and event names are the same HTTP/1 objects.
- `sniResolver` is native glue for Node's SNI callback shape: it calls the wrapper's synchronous resolver and translates the returned `SecureContext` or `null` to Node's native context or no override, without retaining wrapper objects beyond that call.
- Rules entries fix inputs, `thread: "program"`, `requires: "nothing"`, synchronous failure of the underlying Node call and reentry according to actual listener invocation. Incoming headers are read as copies into `Headers`; no raw Node handle enters the public form.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/https-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
