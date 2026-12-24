# node:net

TCP and local-stream sockets. This module owns `AddressInfo`, `ConnectOptions`, `ServerOptions`, `Server` and `Socket`; `node:http`, `node:https`, `node:http2`, `node:tls` and `node:dgram` import `AddressInfo` from here and name it explicitly. `EventSubscription` is from `node:events`; `Duplex` is from `node:stream`. `Socket` exposes the shared stream methods as its own methods and does not inherit from `node:stream`; it can be used through the `node:stream` read/write surface where a consumer only needs those methods.

Text encoding is UTF-8 only, as in `node:fs`. Invalid UTF-8 becomes U+FFFD on read; writes use no BOM.

## node:net

```ts
export class AddressInfo {
    constructor(address: string, family: string, port: uint32);
    readonly address: string;
    readonly family: string;
    readonly port: uint32;
}

export class ConnectOptions {
    constructor(host: string, port: uint32);
    host: string;
    port: uint32;
    localAddress: string | null;
    localPort: uint32 | null;
    family: int32 | null;
}

export class ServerOptions {
    constructor();
    allowHalfOpen: boolean | null;
    pauseOnConnect: boolean | null;
    keepAlive: boolean | null;
    keepAliveInitialDelayMs: uint32 | null;
}

export class Server {
    constructor(handle: owned<ServerHandle>);
    listen(port: uint32, host: string): Task<AddressInfo>;
    listen(port: uint32): Task<AddressInfo>;
    listenPath(path: string): Task<void>;
    address(): AddressInfo | null;
    close(): Task<void>;
    getConnections(): Task<uint32>;
    maxConnections(): int32;
    setMaxConnections(value: int32): void;
    onConnection(handler: owned<(socket: owned<Socket>) => Task<void>>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export class Socket implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    constructor(handle: owned<SocketHandle>);
    connect(options: ConnectOptions): Task<void>;
    connect(port: uint32, host: string): Task<void>;
    connectPath(path: string): Task<void>;
    read(): Task<uint8[] | null>;
    readText(): Task<string | null>;
    write(data: owned<uint8[]>): Task<void>;
    write(data: string): Task<void>;
    end(): Task<void>;
    end(data: string): Task<void>;
    end(data: owned<uint8[]>): Task<void>;
    close(): void;
    pause(): void;
    resume(): void;
    setNoDelay(noDelay: boolean): void;
    setKeepAlive(enable: boolean, initialDelayMs: uint32): void;
    setTimeout(milliseconds: uint32): void;
    isConnected(): boolean;
    isDestroyed(): boolean;
    remoteAddress(): AddressInfo | null;
    localAddress(): AddressInfo | null;
    bytesRead(): int64;
    bytesWritten(): int64;
    ref(): void;
    unref(): void;
    onConnect(handler: owned<() => Task<void>>): EventSubscription;
    onTimeout(handler: owned<() => Task<void>>): EventSubscription;
    onDrain(handler: owned<() => Task<void>>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<(hadError: boolean) => void>): EventSubscription;
    values(): AsyncSequence<uint8[]>;
    finished(): Task<void>;
}

export function createServer(options: ServerOptions, connectionListener: owned<(socket: owned<Socket>) => Task<void>>): Server;
export function createServer(options: ServerOptions): Server;
export function createServer(connectionListener: owned<(socket: owned<Socket>) => Task<void>>): Server;
export function createServer(): Server;

export function connect(options: ConnectOptions): Task<Socket>;
export function connect(port: uint32, host: string): Task<Socket>;
export function connectPath(path: string): Task<Socket>;

export function isIP(input: string): int32;
export function isIPv4(input: string): boolean;
export function isIPv6(input: string): boolean;
```

`EventSubscription` is imported from `node:events`.

## behavior

- `listen` resolves with the bound address once the listener is listening; port `0` returns the assigned port. A second active listen call rejects with `ERR_SERVER_ALREADY_LISTEN`. A bind failure rejects the returned task with the platform error (`EADDRINUSE`, `EADDRNOTAVAIL`, `EACCES`) and also reaches `onError`; when the caller does not await the task, `onError` still receives it and no unhandled rejection is produced.
- `address()` returns `null` before listening and after `close()`; it is a copy. `close()` rejects with `ERR_SERVER_NOT_RUNNING` if the server never listened; otherwise it stops accepting, waits for open connections and resolves. It does not force sockets shut; a handler that never closes a socket prevents settlement. `close()` after a completed close is idempotent and resolves.
- `connect` connects and resolves with the connected socket only after the connection is established. Connection failures reject the task with the platform error and close the internal socket; no `Socket` value is produced. `connectPath` is the local-stream form; on a system without local sockets it fails in the task with the platform error.
- `write` resolves when Node accepts the chunk into its send buffer; awaiting it is the backpressure contract. `write` encodes UTF-8. `end()` flushes and half-closes the write side; `end(text)` and `end(bytes)` write then half-close, and their task settles when the write side is finished. A failed or closed socket fails pending tasks and rejects later ones; nothing throws at the call for a runtime socket failure.
- `read()` returns chunks in arrival order; `readText()` decodes incrementally across chunk boundaries and flushes at EOF; `null` means EOF. The whole body is obtained by repeating until `null`. `close()` destroys immediately: pending `read`/`write`/`end` tasks fail once with `ERR_STREAM_PREMATURE_CLOSE` or the socket error, and later operations fail. A close during a pending read is explicit cancellation.
- Handler tasks for `createServer`, `onConnection`, `onConnect`, `onTimeout` and `onDrain` are started and observed by the wrapper. A failure is reported to the socket's or server's `onError` (creating a socket error report for a connection handler), closes that socket, and never escapes the event loop or becomes an unobserved rejection. If no `onError` subscriber exists, the wrapper still observes the failure and closes the socket.
- `Server` hands each accepted `Socket` to `onConnection` handlers and stops owning it; the handler must close it. With no handler, the socket is closed immediately. `Socket` from `connect` is owned by the caller.
- `setTimeout` arms an idle timer; `onTimeout` fires once and does not close the socket; `0` clears the timer. `pause`/`resume` stop and restart `read` delivery; buffered data stays with Node.
- `EventSubscription.close()` stops future calls and sets `isClosed()` to true; a call already in progress finishes. `ref`/`unref` return nothing; handles are not passed around.

## errors

Argument checks throw at the call: `ERR_INVALID_ARG_TYPE`, `ERR_SOCKET_BAD_PORT`, `ERR_OUT_OF_RANGE` for numbers outside their range. Runtime failures appear in tasks or events with the platform code at the start: `ECONNREFUSED`, `ECONNRESET`, `ETIMEDOUT`, `EADDRINUSE`, `EADDRNOTAVAIL`, `ENOTFOUND`, `EPIPE`, `ERR_STREAM_PREMATURE_CLOSE`, `ERR_SERVER_ALREADY_LISTEN`, `ERR_SERVER_NOT_RUNNING`.

## omissions

| Name | Reason |
| --- | --- |
| `createConnection` | Node alias of `connect`; `connect` returns the task directly. |
| `SocketAddress`, `BlockList` | raw address handles and dynamic predicate lists; programs use `AddressInfo` and compare addresses. |
| `Socket._write`, `_read`, `allowHalfOpen` callback protocol | subclassing hooks and dynamic values; not part of the form. |
| `resetAndDestroy`, `autoSelectFamily` tuning | platform-specific reset/selection policy; `close()` is the portable immediate close. |
| `ref`/`unref` result values | Node returns the socket; handles are not passed around. |

## files and tests

Product paths: `src/net.ts`, `src/net.mjs`, `src/net.rules.json`. Tests under `contract/cases/net/`:

- `net-server-echo.ts` / `.out`: server on port 0; connect, write bytes and text, read back, end and close.
- `net-server-address.ts` / `.out`: `address()` port matches `listen(0)`, family is IPv4 or IPv6.
- `net-listen-path.ts` / `.out`: local path listen and connect on a system with local sockets.
- `net-refused.ts` / `.out` (caught code): connection refused rejects the task with `ECONNREFUSED`.
- `net-eaddrinuse.ts` / `.out` (caught code): second server on the same port rejects with `EADDRINUSE`.
- `net-listen-error-event.ts` / `.out` (caught code): bind error also reaches `onError` without unhandled rejection.
- `net-close-pending-read.ts` / `.out` (caught code): `close()` fails a waiting `read` with `ERR_STREAM_PREMATURE_CLOSE`.
- `net-backpressure.ts` / `.out`: many large awaited writes arrive intact in order.
- `net-timeout.ts` / `.out`: idle `setTimeout` fires once; `setTimeout(0)` clears it.
- `net-half-close.ts` / `.out`: `end()` flushes and the peer observes EOF; `end(text)` and `end(bytes)` work.
- `net-invalid-port.ts` / `.out` (caught code): port above 65535 throws `ERR_SOCKET_BAD_PORT`.
- `net-max-connections.ts` / `.out`: limit refuses extra connections without closing the listener.
- `net-connection-handler-error.ts` / `.out`: failing connection handler reaches server `onError`; socket closes; server stays up.
- `net-subscription-close.ts` / `.out`: closed `EventSubscription` receives no further connections; `isClosed()` is true.

## JavaScript implementation

Use Promises for native waits and observe every asynchronous handler per design section 8. Registration and value access are synchronous. Native helpers only adapt uncopied Node option objects, dynamic address records and typed events.

`src/net.mjs` with `src/net.rules.json`:
- `createServer(allowHalfOpen, pauseOnConnect, keepAlive, keepAliveInitialDelayMs): native net.Server` and `connect(host, port, localAddress, localPort, family): native net.Socket`, `connectPath(path): native net.Socket` build Node's plain options objects (a description cannot pass plain data that is not copied) and call `net.createServer`/`net.connect`. `server.listen` calls with a port/host or path use the typed descriptions directly.
- `serverAddressText(server): string | null`, `serverAddressFamily(server): string | null`, `serverAddressPort(server): uint32 | null`, and the same three for `socketRemote...` and `socketLocal...` read Node's dynamic address records into strings and numbers. `null` means no address. They never return a native address object.
- Typed event helpers taking the native object and a void-returning sink, returning a remover `() => void`: `onConnection`, `onServerListening`, `onServerError`, `onServerClose`, `onSocketConnect`, `onSocketClose`, `onSocketError`, `onSocketTimeout`, `onSocketDrain`. Node's event arguments are one `Unknown[]`; each helper fixes the event name and argument shape. The wrapper starts and observes the returned `Task`; the sink returns `void`.
- Each entry in `net.rules.json` fixes inputs, `thread: "program"`, `requires: "nothing"`, whether the synchronous Node call can throw and reentry according to actual listener invocation. No state, cache, timers or second socket implementation.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/net-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
