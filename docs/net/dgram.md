# node:dgram

UDP sockets (`udp4` and `udp6`). This module owns `RemoteInfo`, `SocketOptions` and `Socket`; `AddressInfo` is owned by `node:net` and imported from there. `EventSubscription` is from `node:events`. A `Socket` owns one bound UDP endpoint; `send` resolves after the datagram is handed to the system, and `onMessage` delivers each received datagram with a copied sender address. No stream object is involved.

## node:dgram

```ts
export class RemoteInfo {
    constructor(address: string, family: string, port: uint32, size: uint32);
    readonly address: string;
    readonly family: string;
    readonly port: uint32;
    readonly size: uint32;
}

export class SocketOptions {
    constructor(family: string);
    family: string;
    reuseAddr: boolean | null;
    ipv6Only: boolean | null;
    recvBufferSize: uint32 | null;
    sendBufferSize: uint32 | null;
}

export class Socket {
    constructor(handle: owned<SocketHandle>);
    bind(port: uint32, address: string): Task<void>;
    bind(port: uint32): Task<void>;
    bindPath(path: string): Task<void>;
    address(): AddressInfo;
    send(message: owned<uint8[]>, port: uint32, address: string): Task<uint32>;
    sendText(message: string, port: uint32, address: string): Task<uint32>;
    close(): Task<void>;
    isClosed(): boolean;
    setBroadcast(flag: boolean): void;
    setTTL(ttl: uint32): void;
    setMulticastTTL(ttl: uint32): void;
    setMulticastLoopback(flag: boolean): void;
    addMembership(multicastAddress: string, multicastInterface: string): void;
    addMembership(multicastAddress: string): void;
    dropMembership(multicastAddress: string, multicastInterface: string): void;
    dropMembership(multicastAddress: string): void;
    ref(): void;
    unref(): void;
    onMessage(handler: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export function createSocket(options: SocketOptions, messageListener: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>): Socket;
export function createSocket(options: SocketOptions): Socket;
export function createSocket(family: string, messageListener: owned<(message: owned<uint8[]>, info: owned<RemoteInfo>) => Task<void>>): Socket;
export function createSocket(family: string): Socket;
```

`AddressInfo` is imported from `node:net`; `EventSubscription` from `node:events`.

## behavior

- `createSocket` creates an unbound socket. The family is `"udp4"` or `"udp6"`; any other text throws `ERR_INVALID_ARG_VALUE`. `bind` resolves when the address is bound; port `0` selects an ephemeral port and `address()` returns it. Calling `bind` twice rejects with `ERR_SOCKET_ALREADY_BOUND`. A bind failure rejects the task and reaches `onError`.
- `send` copies the payload before the call returns; the task resolves with the number of bytes sent once the system accepts the datagram. `send` before `bind` auto-binds as in Node. A datagram larger than the platform limit rejects with `EMSGSIZE`. Awaiting the send task is the only flow control UDP has. `sendText` encodes UTF-8 then sends the bytes.
- `address()` returns a copy of the bound address; before bind or after close it throws `ERR_SOCKET_DGRAM_NOT_RUNNING`. `close()` stops receiving, waits for accepted sends, closes the socket and resolves; a second `close()` rejects with `ERR_SOCKET_DGRAM_NOT_RUNNING`. `isClosed()` becomes true once close starts. `close()` is the cancellation: no messages are delivered after it starts, and sends attempted after close reject with `ERR_SOCKET_DGRAM_NOT_RUNNING` (or the platform socket-closed code).
- Incoming datagrams are copied into a fresh `uint8[]` before the `onMessage` handler receives them; the handler may keep the array. `RemoteInfo.size` is the byte count. Handlers are called in arrival order. A handler returning a failing `Task` is observed by the wrapper, reported on `onError`, and does not stop later datagrams or become an unobserved rejection. With no `onError` subscriber the wrapper still observes the failure.
- Message listeners passed to `createSocket` are registered as the first `onMessage` handler. A listener failure follows the same rule as above.
- `setBroadcast`, TTL and multicast membership may be called only while bound and not closing; otherwise they throw `ERR_SOCKET_DGRAM_NOT_RUNNING` or `ERR_SOCKET_NOT_BOUND` as Node does. `addMembership`/`dropMembership` without an interface use the default interface.
- `bindPath` binds a local datagram address on systems that support it; elsewhere it rejects in the task with the platform error.
- `EventSubscription.close()` stops future calls and makes `isClosed()` true; a call already in progress finishes.

## errors

Argument checks throw `ERR_SOCKET_BAD_PORT`, `ERR_INVALID_ARG_TYPE`, `ERR_INVALID_ARG_VALUE` or `ERR_OUT_OF_RANGE` at the call. Runtime failures are task failures or `onError` events with the platform code at the start: `EADDRINUSE`, `EADDRNOTAVAIL`, `EMFILE`, `EMSGSIZE`, `ENETUNREACH`, `EHOSTUNREACH`, `EACCES`, `ERR_SOCKET_DGRAM_NOT_RUNNING`, `ERR_SOCKET_ALREADY_BOUND`. Handler failures never crash the process.

## omissions

| Name | Reason |
| --- | --- |
| `socket.connect` and connected UDP behavior | connected UDP filters peers and changes error delivery; ordinary request/response programs use `send` + `onMessage` with explicit addresses. |
| immediate destroy / `closeImmediately` | Node's public `dgram.Socket` has no destroy method; `close()` is the cancellation and waits for accepted sends, while later sends fail. |
| `setRecvBufferSize`, `getRecvBufferSize`, `setSendBufferSize`, `getSendBufferSize`, `getSendQueueSize`, `getSendQueueCount` | kernel buffer tuning and queue introspection; options fields set initial sizes and the rest are platform diagnostics. |
| callback-only constructor with a raw handle, `send` with `AddressInfo` | subclassing/raw handle input is excluded; address and port are separate typed inputs. |

## files and tests

Product paths: `src/dgram.ts`, `src/dgram.mjs`, `src/dgram.rules.json`. Tests under `contract/cases/net/`:

- `dgram-udp4-roundtrip.ts` / `.out`: two sockets on port 0 send bytes and text; received bytes are copied and `RemoteInfo` address/port/size match.
- `dgram-udp6-roundtrip.ts` / `.out`: IPv6 loopback round-trip when available; otherwise the runner records a clear skip outcome.
- `dgram-port-zero.ts` / `.out`: `address()` reports a non-zero assigned port; binding twice rejects with `ERR_SOCKET_ALREADY_BOUND`.
- `dgram-send-unbound.ts` / `.out`: send auto-binds and delivers a datagram.
- `dgram-oversize.ts` / `.out` (caught code): oversized datagram rejects the send task with `EMSGSIZE`.
- `dgram-close-stops-sends.ts` / `.out` (caught code): sends after close reject; `isClosed()` is true; second `close()` rejects.
- `dgram-close-waits.ts` / `.out`: `close()` resolves after accepted sends complete and `onClose` fires.
- `dgram-handler-error.ts` / `.out`: failing message handler reaches `onError`; a later datagram is still delivered.
- `dgram-multicast-config.ts` / `.out` (or `.err` when multicast is unavailable): TTL/broadcast bounds are checked and invalid values throw.
- `dgram-subscription-close.ts` / `.out`: closed `EventSubscription` receives no later datagram; `isClosed()` is true.
- `dgram-invalid-port.ts` / `.out` (caught code): port above 65535 throws `ERR_SOCKET_BAD_PORT`.
- `dgram-address-info-shared.ts` / `.out`: `address()` returns a `node:net` `AddressInfo` value.

## JavaScript implementation

Use Promises for native waits and observe every asynchronous handler per design section 8. Registration and value access are synchronous. Native helpers adapt the uncopied socket options object, the callback-based `send` result, the dynamic bound-address record and fixed event shapes.

`src/dgram.mjs` with `src/dgram.rules.json`:
- `createSocket(family, reuseAddr, ipv6Only, recvBufferSize, sendBufferSize): native dgram.Socket` builds Node's plain options object and calls `dgram.createSocket`. `bind`, `bindPath`, `address` and the socket configuration methods use the typed descriptions directly.
- `send(nativeSocket, message: uint8[], port, address, sink(err: Error | null, bytes: uint32): void): void` attaches Node's `send` callback protocol because Node reports the sent byte count and error through a callback; the sink returns `void`. The wrapper settles the returned `Task` and retains the owned byte array until it settles; native waits return Promises.
- `addressText(nativeSocket): string`, `addressFamily(nativeSocket): string`, `addressPort(nativeSocket): uint32` read Node's dynamic address record into strings and a number; no native address object is returned. The wrapper builds the `node:net` `AddressInfo` copy.
- `onMessage(nativeSocket, sink(message: native buffer, address: string, family: string, port: uint32, size: uint32): void): () => void` attaches the fixed `message` event and extracts the sender fields in native glue so no dynamic `RemoteInfo` record crosses the boundary. `onListening`, `onError` and `onClose` use the same fixed-shape sink pattern. Each returns a remover `() => void`; the wrapper copies `message` into `uint8[]` and starts/observes the handler `Task`.
- Each entry in `dgram.rules.json` fixes inputs, `thread: "program"`, `requires: "nothing"`, whether the synchronous Node call can throw and reentry according to actual listener invocation. No caching, state, timers or second socket implementation.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/dgram-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
