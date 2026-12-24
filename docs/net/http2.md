# node:http2

HTTP/2 cleartext (`h2c`) and TLS (`h2`) servers and clients. `Headers` is owned by `node:http` and imported from there; this module does not redeclare it. `AddressInfo` is owned by `node:net`; `EventSubscription` by `node:events`; `SecureContext` by `node:tls`. A session is one connection; each request/response is a stream exposing the shared read/write/end/close methods as its own methods, without stream inheritance.

## node:http2

```ts
export class Settings {
    constructor();
    headerTableSize: uint32 | null;
    enablePush: boolean | null;
    maxConcurrentStreams: uint32 | null;
    initialWindowSize: uint32 | null;
    maxFrameSize: uint32 | null;
    maxHeaderListSize: uint32 | null;
}

export class ServerOptions {
    constructor();
    settings: Settings | null;
    peerMaxConcurrentStreams: uint32 | null;
}

export class SecureServerOptions {
    constructor(key: string, cert: string);
    key: string;
    cert: string;
    ca: string | null;
    passphrase: string | null;
    minVersion: string | null;
    maxVersion: string | null;
    alpnProtocols: string[] | null;
    sniCallback: ((servername: string) => SecureContext | null) | null;
    settings: Settings | null;
    peerMaxConcurrentStreams: uint32 | null;
}

export class ClientSessionOptions {
    constructor();
    ca: string | null;
    cert: string | null;
    key: string | null;
    passphrase: string | null;
    rejectUnauthorized: boolean | null;
    servername: string | null;
    minVersion: string | null;
    maxVersion: string | null;
    settings: Settings | null;
    peerMaxConcurrentStreams: uint32 | null;
}

export class ClientSessionRequestOptions {
    constructor();
    endStream: boolean | null;
    exclusive: boolean | null;
    waitForTrailers: boolean | null;
    timeout: uint32 | null;
}

export class Server {
    constructor(handle: owned<ServerHandle>);
    listen(port: uint32, host: string): Task<AddressInfo>;
    listen(port: uint32): Task<AddressInfo>;
    address(): AddressInfo | null;
    close(): Task<void>;
    setTimeout(milliseconds: uint32): void;
    onSession(handler: owned<(session: owned<ServerHttp2Session>) => Task<void>>): EventSubscription;
    onStream(handler: owned<(stream: owned<ServerHttp2Stream>, headers: owned<Headers>) => Task<void>>): EventSubscription;
    onSessionError(handler: owned<(error: Error) => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onTimeout(handler: owned<() => void>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export class SecureServer {
    constructor(handle: owned<SecureServerHandle>);
    listen(port: uint32, host: string): Task<AddressInfo>;
    listen(port: uint32): Task<AddressInfo>;
    address(): AddressInfo | null;
    close(): Task<void>;
    setTimeout(milliseconds: uint32): void;
    onSession(handler: owned<(session: owned<ServerHttp2Session>) => Task<void>>): EventSubscription;
    onStream(handler: owned<(stream: owned<ServerHttp2Stream>, headers: owned<Headers>) => Task<void>>): EventSubscription;
    onSessionError(handler: owned<(error: Error) => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onTimeout(handler: owned<() => void>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export class ClientHttp2Session {
    constructor(handle: owned<ClientHttp2SessionHandle>);
    request(headers: Headers, options: ClientSessionRequestOptions): ClientHttp2Stream;
    request(headers: Headers): ClientHttp2Stream;
    ping(): Task<void>;
    ping(data: owned<uint8[]>): Task<void>;
    settings(): Settings;
    remoteSettings(): Settings;
    close(): Task<void>;
    destroy(): void;
    setTimeout(milliseconds: uint32): void;
    onSettings(handler: owned<(settings: owned<Settings>) => void>): EventSubscription;
    onGoaway(handler: owned<(errorCode: uint32, lastStreamID: uint32, opaqueData: owned<uint8[]>) => void>): EventSubscription;
    onTimeout(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export class ServerHttp2Session {
    constructor(handle: owned<ServerHttp2SessionHandle>);
    ping(): Task<void>;
    ping(data: owned<uint8[]>): Task<void>;
    settings(): Settings;
    remoteSettings(): Settings;
    close(): Task<void>;
    destroy(): void;
    setTimeout(milliseconds: uint32): void;
    onSettings(handler: owned<(settings: owned<Settings>) => void>): EventSubscription;
    onGoaway(handler: owned<(errorCode: uint32, lastStreamID: uint32, opaqueData: owned<uint8[]>) => void>): EventSubscription;
    onTimeout(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export class ServerHttp2Stream implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    constructor(handle: owned<ServerHttp2StreamHandle>);
    respond(headers: Headers, endStream: boolean, waitForTrailers: boolean): void;
    respond(headers: Headers, endStream: boolean): void;
    respond(headers: Headers): void;
    additionalHeaders(headers: Headers): void;
    sendTrailers(headers: Headers): void;
    onWantTrailers(handler: owned<() => void>): EventSubscription;
    read(): Task<uint8[] | null>;
    readText(): Task<string | null>;
    write(data: owned<uint8[]>): Task<void>;
    write(data: string): Task<void>;
    end(): Task<void>;
    end(data: string): Task<void>;
    end(data: owned<uint8[]>): Task<void>;
    close(): void;
    closeWithCode(code: uint32): void;
    id(): uint32;
    closed(): boolean;
    destroyed(): boolean;
    setTimeout(milliseconds: uint32): void;
    onTrailers(handler: owned<(headers: owned<Headers>) => void>): EventSubscription;
    onTimeout(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
    values(): AsyncSequence<uint8[]>;
    finished(): Task<void>;
}

export class ClientHttp2Stream implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    constructor(handle: owned<ClientHttp2StreamHandle>);
    responseHeaders(): Task<Headers>;
    sendTrailers(headers: Headers): void;
    onWantTrailers(handler: owned<() => void>): EventSubscription;
    read(): Task<uint8[] | null>;
    readText(): Task<string | null>;
    write(data: owned<uint8[]>): Task<void>;
    write(data: string): Task<void>;
    end(): Task<void>;
    end(data: string): Task<void>;
    end(data: owned<uint8[]>): Task<void>;
    close(): void;
    closeWithCode(code: uint32): void;
    id(): uint32;
    closed(): boolean;
    destroyed(): boolean;
    setTimeout(milliseconds: uint32): void;
    onTrailers(handler: owned<(headers: owned<Headers>) => void>): EventSubscription;
    onTimeout(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
    values(): AsyncSequence<uint8[]>;
    finished(): Task<void>;
}

export function createServer(options: ServerOptions, onSession: owned<(session: owned<ServerHttp2Session>) => Task<void>>): Server;
export function createServer(options: ServerOptions): Server;
export function createServer(onSession: owned<(session: owned<ServerHttp2Session>) => Task<void>>): Server;
export function createServer(): Server;

export function createSecureServer(options: SecureServerOptions, onSession: owned<(session: owned<ServerHttp2Session>) => Task<void>>): SecureServer;
export function createSecureServer(options: SecureServerOptions): SecureServer;

export function connect(authority: string, options: ClientSessionOptions): Task<ClientHttp2Session>;
export function connect(authority: string): Task<ClientHttp2Session>;
```

`Headers` is imported from `node:http`; `EventSubscription` from `node:events`; `AddressInfo` from `node:net`; `SecureContext` from `node:tls`.

All timeout and delay fields and arguments in this module are milliseconds.

## behavior

- `connect(authority)` accepts `http://host:port` or `https://host:port` and resolves with the session after the connection, protocol preface and initial settings exchange. Connection and TLS failures reject the task with the platform error and close the internal session; no session value is produced. `createServer`/`createSecureServer` do not listen until `listen`; bind failures reject `listen` and reach `onError`, with no unhandled rejection if the task is not awaited.
- A server delivers connections through `onSession` and new streams through `onStream` with the request `Headers` (including `:method`, `:path`, `:scheme` and `:authority`). Handler tasks for sessions, streams and stream/session events are started and observed by the wrapper; a failure reaches the owning `onError`, closes the stream/session as described, and never escapes the event loop or becomes an unobserved rejection. A secure-server TLS handshake failure is reported on `onError` and the connection is dropped.
- `Settings` values are copied at the call. `settings()` returns local effective values; `remoteSettings()` returns the last peer values; `onSettings` receives a copy of each peer change. `null` means the setting was not supplied or reported; protocol defaults apply.
- `ClientHttp2Session.request(headers)` opens a stream and returns it immediately. Request headers include `:method`, `:path` and `:scheme`; a header whose name begins with `:` is a pseudo-header. `responseHeaders()` resolves with a copy once response headers arrive, rejects if the stream or session closes first. The body is read with `read()`/`readText()` until `null`; response trailers arrive through `onTrailers`.
- `ServerHttp2Stream.respond(headers)` sends response headers without ending; `respond(headers, true)` ends the stream. `additionalHeaders` sends an informational response before the final headers. `write`/`write` await HTTP/2 flow-control window availability; awaiting is backpressure. `end()`/`end(text)`/`end(bytes)` flush and send END_STREAM. A stream ends or closes once; later writes fail in the task.
- For both directions choose `waitForTrailers` when starting the request or response. After the last data frame the sender receives `onWantTrailers` and calls `sendTrailers` once. Calling it too early fails with `ERR_HTTP2_TRAILERS_NOT_READY`. `read`/`readText`/`write`/`write`/`end`/`close` follow the same flow-control and pending-task rules on both stream classes.
- Session `close()` is graceful: sends GOAWAY, refuses new streams, waits for active streams and resolves; `destroy()` is immediate and fails pending tasks once. Stream `close()` destroys the stream and fails pending tasks; `closeWithCode(code)` sends RST_STREAM and closes the stream. A session `destroy()` fails streams, `responseHeaders()` and pending `ping()` tasks with `ERR_HTTP2_STREAM_ERROR`/`ERR_STREAM_PREMATURE_CLOSE` or the session error.
- `ping()` resolves on PING ACK; with `ping(data)` the payload is copied before sending. It rejects with `ERR_HTTP2_PING_CANCEL` or the session error if the session closes first. `onGoaway` receives a copy of the error code, last stream id and opaque payload bytes.
- `onStream` receives streams already associated with the server's session; a stream that no `onStream` handler claims is closed with RST_STREAM. `ServerHttp2Stream` and `ClientHttp2Stream` are owned by the handler that receives them; each must be answered/ended/closed. `Server.close()` waits for open sessions and streams; `destroy()` and stream `close()` are the explicit cancellation.
- `EventSubscription.close()` stops future calls and makes `isClosed()` true; a call already in progress finishes. `Headers` copies values at the call; `names()` returns lower-case names in insertion order, including pseudo-header names beginning with `:`.

## errors

Invalid setting values, header names/values or pseudo-header combinations throw `ERR_HTTP2_INVALID_SETTING_VALUE`, `ERR_INVALID_HTTP_TOKEN` or `ERR_HTTP2_INVALID_HEADER_VALUE` at the call. Runtime failures are task failures or events with codes preserved at the start: `ECONNREFUSED`, `ECONNRESET`, `ERR_HTTP2_STREAM_ERROR`, `ERR_HTTP2_STREAM_CANCEL`, `ERR_HTTP2_SESSION_ERROR`, `ERR_HTTP2_GOAWAY_SESSION`, `ERR_HTTP2_PING_CANCEL`, `ERR_STREAM_PREMATURE_CLOSE`, `ERR_SERVER_NOT_RUNNING`. Closing or destroying fails pending tasks once; handler failures never crash the process.

## omissions

| Name | Reason |
| --- | --- |
| server push (`pushStream`, push options and push events) | RFC 9113 disables server push; the push protocol additionally exposes promised-stream callbacks and dynamic push records with no closed typed value form. |
| compatibility API (`createServer` with an HTTP/1 request handler) | HTTP/1 and HTTP/2 handlers use different stream types, and the form has no dynamic compatibility adapter between them. |
| `session.socket`, `setLocalWindowSize`, `getPackedSettings`, `getUnpackedSettings` | `session.socket` is a raw platform socket handle; packed settings are binary encodings rather than the typed `Settings` value. |
| `stream.priority`, `stream.sentInfoHeaders` | priority is removed by RFC 9113; sent-info headers are a dynamic record with no closed typed form. |

## files and tests

Product paths: `src/http2.ts`, `src/http2.mjs`, `src/http2.rules.json`. Tests under `contract/cases/net/`:

- `http2-cleartext-roundtrip.ts` / `.out`: h2c server answers GET text and POST bytes; client reads response headers and body.
- `http2-secure-roundtrip.ts` / `.out`: self-signed h2 server with trusted CA round-trips text and bytes.
- `http2-pseudo-headers.ts` / `.out`: server sees `:method`/`:path`; client sends custom header.
- `http2-streaming-backpressure.ts` / `.out`: many awaited writes; receiver reads all bytes in order.
- `http2-end-overloads.ts` / `.out`: response with empty `end()`, `end(text)` and `end(bytes)`.
- `http2-trailers.ts` / `.out`: request and response trailers follow the last data frame. Also test informational headers before final headers and early sendTrailers failure.
- `http2-settings.ts` / `.out`: configured initial settings appear in `settings()`; `onSettings` and `remoteSettings()` deliver peer values.
- `http2-ping.ts` / `.out`: `ping()` and `ping(data)` resolve; on closed session reject with `ERR_HTTP2_PING_CANCEL`.
- `http2-goaway.ts` / `.out`: `close()` sends GOAWAY and resolves after the active stream; `onGoaway` reports code and copied payload.
- `http2-stream-cancel.ts` / `.out` (caught code): `closeWithCode(0x8)` causes the peer stream to fail with `ERR_HTTP2_STREAM_ERROR`.
- `http2-connection-refused.ts` / `.out` (caught code): `connect` rejects with `ECONNREFUSED`.
- `http2-close-pending-read.ts` / `.out` (caught code): session `destroy()` fails a waiting read with premature close.
- `http2-handler-error.ts` / `.out`: failing stream handler reaches `onError`; a second connection succeeds.
- `http2-invalid-settings.ts` / `.out` (caught code): out-of-range settings value throws at the call.
- `http2-subscription-close.ts` / `.out`: closed `EventSubscription` receives no further events; `isClosed()` is true.

## JavaScript implementation

Use Promises for native waits and observe every asynchronous handler per design section 8. Registration and value access are synchronous. Native helpers adapt uncopied Node option objects, dynamic settings and headers records, callback-based `ping` and fixed event shapes.

`src/http2.mjs` with `src/http2.rules.json`:
- `createServer(headerTableSize, enablePush, maxConcurrentStreams, initialWindowSize, maxFrameSize, maxHeaderListSize, peerMaxConcurrentStreams): native Http2Server`, `createSecureServer(key, cert, ca, passphrase, minVersion, maxVersion, alpnProtocols, sniResolver, settings fields, peerMaxConcurrentStreams): native Http2SecureServer`, and `connect(authority, ca, cert, key, passphrase, rejectUnauthorized, servername, minVersion, maxVersion, settings fields, peerMaxConcurrentStreams): native ClientHttp2Session` build Node plain options objects and call `http2.createServer`/`createSecureServer`/`connect`. `sniResolver` adapts Node's SNI callback protocol for the secure server.
- `requestStream(session, names: string[], values: string[][], endStream, exclusive, timeout): native ClientHttp2Stream`, `respond(stream, names: string[], values: string[][], endStream: boolean): void`, `additionalHeaders(stream, names: string[], values: string[][]): void` build Node's dynamic header record and request options object, then call `session.request`, `stream.respond` or `stream.additionalHeaders`. Forward waitForTrailers on the first two and use the same field translation for `stream.sendTrailers`.
- `responseHeaders(stream): native headers` is not returned to public code: `onStreamResponse(stream, sink)` delivers the fixed `response` event; the wrapper reads the native headers through `headersNames(nativeHeaders): string[]`, `headersFirst(nativeHeaders, name): string | null`, `headersValues(nativeHeaders, name): string[]` into a `Headers` copy. The same three header readers serve `onStream` and `onTrailers` payloads.
- `localSettingHeaderTableSize(session)`, `localSettingEnablePush`, `localSettingMaxConcurrentStreams`, `localSettingInitialWindowSize`, `localSettingMaxFrameSize`, `localSettingMaxHeaderListSize`, and the same six with `remoteSetting...`, each return the typed value or `null`, reading Node's dynamic settings record into a `Settings` copy.
- `ping(session, sink): void` and `pingWithPayload(session, payload: owned<uint8[]>, sink): void` attach Node's `session.ping` callback protocol; the sink receives an error or `null`. The wrapper settles the returned `Task`; the native wait returns a Promise.
- Typed event helpers taking the native object and a void-returning sink, returning a remover `() => void`: `onSession`, `onServerStream`, `onServerSessionError`, `onServerError`, `onServerTimeout`, `onServerListening`, `onServerClose`, `onSessionSettings`, `onSessionGoaway`, `onSessionTimeout`, `onSessionError`, `onSessionClose`, `onStreamResponse`, `onStreamTrailers`, `onStreamTimeout`, `onStreamError`, `onStreamClose`. Node's event arguments are one `Unknown[]`; each helper fixes the event name and argument shape; `onGoaway` payload bytes and trailer headers are copied by the wrapper.
- Each entry in `http2.rules.json` fixes inputs, `thread: "program"`, `requires: "nothing"`, whether the synchronous Node call can throw and reentry according to actual listener invocation. No state, cache or second HTTP/2 implementation.

[Node HTTP/2 stream operations](https://nodejs.org/api/http2.html#http2streamadditionalheadersheaders) distinguish informational headers and trailers.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/http2-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
