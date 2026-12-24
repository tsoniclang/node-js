# node:tls

TLS over TCP with PEM credentials. This module owns `SecureContext`, `PeerCertificate`, `SecureContextOptions`, `ServerOptions`, `ConnectOptions`, `Server` and `TLSSocket`; `node:https` imports `TLSSocket` and `SecureContext` from here. `AddressInfo` is owned by `node:net`; `EventSubscription` by `node:events`. `TLSSocket` exposes the shared stream methods as its own methods and does not inherit from `node:net` or `node:stream`.

## node:tls

```ts
export class SecureContext {
    private constructor();
}

export class PeerCertificate {
    constructor(subject: string, issuer: string, subjectAltName: string, validFrom: string, validTo: string, fingerprint256: string);
    readonly subject: string;
    readonly issuer: string;
    readonly subjectAltName: string;
    readonly validFrom: string;
    readonly validTo: string;
    readonly fingerprint256: string;
}

export class SecureContextOptions {
    constructor();
    key: string | null;
    cert: string | null;
    ca: string | null;
    passphrase: string | null;
    ciphers: string | null;
    minVersion: string | null;
    maxVersion: string | null;
}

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
}

export class ConnectOptions {
    constructor(host: string, port: uint32);
    host: string;
    port: uint32;
    servername: string | null;
    ca: string | null;
    cert: string | null;
    key: string | null;
    passphrase: string | null;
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
    setSecureContext(options: ServerOptions): void;
    onSecureConnection(handler: owned<(socket: owned<TLSSocket>) => Task<void>>): EventSubscription;
    onListening(handler: owned<() => void>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<() => void>): EventSubscription;
}

export class TLSSocket implements ReadableSource, WritableSink, StreamStage, StreamCompletion {
    constructor(handle: owned<TLSSocketHandle>);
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
    authorized(): boolean | null;
    getProtocol(): string | null;
    getCipherName(): string | null;
    getAlpnProtocol(): string | null;
    getPeerCertificate(): PeerCertificate | null;
    getServername(): string | null;
    setServername(name: string): void;
    remoteAddress(): AddressInfo | null;
    localAddress(): AddressInfo | null;
    bytesRead(): int64;
    bytesWritten(): int64;
    onSecureConnect(handler: owned<() => Task<void>>): EventSubscription;
    onTimeout(handler: owned<() => Task<void>>): EventSubscription;
    onDrain(handler: owned<() => Task<void>>): EventSubscription;
    onError(handler: owned<(error: Error) => void>): EventSubscription;
    onClose(handler: owned<(hadError: boolean) => void>): EventSubscription;
    values(): AsyncSequence<uint8[]>;
    finished(): Task<void>;
}

export function createServer(options: ServerOptions, secureConnectionListener: owned<(socket: owned<TLSSocket>) => Task<void>>): Server;
export function createServer(options: ServerOptions): Server;

export function connect(options: ConnectOptions): Task<TLSSocket>;
export function connect(port: uint32, host: string): Task<TLSSocket>;

export function createSecureContext(options: SecureContextOptions): SecureContext;
export function DEFAULT_MIN_VERSION(): string;
export function DEFAULT_MAX_VERSION(): string;
export function getCiphers(): string[];
export function checkServerIdentity(hostname: string, certificate: PeerCertificate): Error | null;
```

`AddressInfo` is imported from `node:net`; `EventSubscription` from `node:events`.

## behavior

- `connect` performs the TCP connect and TLS handshake and resolves only after the handshake completes and identity verification passes. A certificate or socket failure rejects the task with the platform code at the start (`ERR_TLS_CERT_ALTNAME_INVALID`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `ECONNREFUSED`, `ETIMEDOUT`) and closes the internal socket; no `TLSSocket` is produced. `connect(port, host)` uses host as the default SNI name when it is a DNS name.
- `authorized()` is true only when verification succeeded; with `rejectUnauthorized: false` the socket connects with `authorized() === false`. `null` means the handshake has not completed.
- `getPeerCertificate()` returns a copy of the certificate strings, or `null` before the handshake or when the peer sent none. No native X.509 handle is exposed. `getCipherName`, `getProtocol`, `getAlpnProtocol` and `getServername` return copies or `null`.
- `read`/`readText`/`write`/`write`/`end`/`close`, backpressure, pending-task failure and half-close follow `node:net`. `close()` destroys the TLS session immediately and fails pending tasks once. `end()`/`end(text)`/`end(bytes)` flush, then send close-notify.
- `createServer` does not listen until `listen`. A bind failure rejects `listen` and reaches `onError`; if the task is not awaited there is no unhandled rejection. TLS handshake failures reach `onSecureConnection` only after success; failed handshakes are reported to `onError` and the connection is closed.
- Handler tasks passed to `createServer`, `onSecureConnection` and `onSecureConnect` are started and observed by the wrapper. A failure reaches `onError` and closes the socket; it never escapes the event loop or becomes an unobserved rejection. With no `onError` subscriber the wrapper still observes the failure and closes the socket.
- `setSecureContext` affects new handshakes only; established sockets keep their original context. `sniCallback` runs synchronously during the handshake on the program thread; returning `null` keeps the default context, and a thrown error aborts the handshake and is reported as a TLS error.
- `close()` on the server stops accepting and waits for open sockets; the caller owns sockets delivered to `onSecureConnection`/`connect` and must close them. `SecureContext` is retained by the server or socket that uses it and has no close.
- `EventSubscription.close()` stops future calls and makes `isClosed()` true; a call already in progress finishes.

## errors

Missing or malformed PEM, wrong option types and out-of-range values throw at `createServer`, `connect`, `createSecureContext` or `setSecureContext` with `ERR_INVALID_ARG_TYPE`, `ERR_INVALID_ARG_VALUE` or the TLS parser error. Runtime TLS, socket and certificate errors are task failures or `onError` events with the platform code at the start: `ECONNREFUSED`, `ECONNRESET`, `ETIMEDOUT`, `ERR_TLS_CERT_ALTNAME_INVALID`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `ERR_SSL_...`, `ERR_STREAM_PREMATURE_CLOSE`, `ERR_SERVER_NOT_RUNNING`.

## omissions

| Name | Reason |
| --- | --- |
| `pfx`, `secureProtocol`, `sigalgs`, `ecdhCurve` and other low-level TLS knobs | PEM key/cert/CA with min/max version and ALPN cover ordinary configuration; PKCS#12 parsing and cipher tuning need extra parsers and are not portable across targets. |
| `TLSSocket` constructor with a raw `net.Socket` | platform handle input; use `connect` or the server listener. |
| `connect(port, host, options)` three-argument form | one `ConnectOptions` value carries host, port and TLS fields; a second TLS-only class would duplicate it. |
| `server.setTicketKeys`, session-resumption events, `ALPNCallback` | external session-ticket handles and Node-specific callback structures; no measured program uses them. |
| `getCertificate()` / `getPeerX509Certificate()` | returns native X.509 handles; `PeerCertificate` is the portable value form. |

## files and tests

Product paths: `src/tls.ts`, `src/tls.mjs`, `src/tls.rules.json`. Tests under `contract/cases/net/`:

- `tls-server-client.ts` / `.out`: generated fixture; server accepts, client verifies with CA, text and bytes echo.
- `tls-unauthorized.ts` / `.out` (caught code): client without CA fails verification with a certificate code.
- `tls-reject-false.ts` / `.out`: connection succeeds with `authorized() === false`.
- `tls-sni.ts` / `.out`: two contexts selected by `sniCallback`; matching certificate is presented.
- `tls-alpn.ts` / `.out`: offered protocol selected and reported by `getAlpnProtocol()`.
- `tls-protocol-version.ts` / `.out`: `getProtocol()` is within min/max version.
- `tls-peer-certificate.ts` / `.out`: subject, issuer, validity and fingerprint are non-empty copies.
- `tls-set-context.ts` / `.out`: new handshake uses the replaced context; established socket keeps the old one.
- `tls-close-pending-read.ts` / `.out` (caught code): `close()` fails a waiting read with `ERR_STREAM_PREMATURE_CLOSE`.
- `tls-bad-pem.ts` / `.out` (caught code): malformed key throws at the call.
- `tls-handler-error.ts` / `.out`: failing secure-connection handler reaches `onError`; later connection succeeds.
- `tls-listen-error.ts` / `.out` (caught code): bind error rejects `listen` and reaches `onError`.
- `tls-subscription-close.ts` / `.out`: closed `EventSubscription` receives no further connections; `isClosed()` is true.
- `tls-check-identity.ts` / `.out`: `checkServerIdentity` returns `null` for a matching name and an `Error` text with a TLS code for a mismatch.

## JavaScript implementation

Use Promises for native waits and observe every asynchronous handler per design section 8. Registration and value access are synchronous. Native helpers adapt uncopied Node option objects, the dynamic peer-certificate record, the SNI callback protocol and typed events.

`src/tls.mjs` with `src/tls.rules.json`:
- `createServer(key, cert, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion, alpnProtocols, sniResolver): native tls.Server`, `connect(host, port, servername, ca, cert, key, passphrase, rejectUnauthorized, minVersion, maxVersion, alpnProtocols): native TLSSocket`, and `createSecureContext(key, cert, ca, passphrase, ciphers, minVersion, maxVersion): native SecureContext` build Node's plain options objects and call `tls.createServer`, `tls.connect` and `tls.createSecureContext`. `setSecureContext(server, nativeContext)` calls the server method.
- `setSniResolver(nativeServer, resolver)` adapts Node's SNI callback protocol to the synchronous `(servername) => SecureContext | null` contract; it calls the wrapper resolver, returns the native context or no override, and keeps no wrapper value after the call. `sniResolver` in `createServer` is the same glue.
- `peerCertSubject(socket): string | null`, `peerCertIssuer(socket)`, `peerCertSubjectAltName(socket)`, `peerCertValidFrom(socket)`, `peerCertValidTo(socket)`, `peerCertFingerprint256(socket)`, each `string | null`, read fields directly from Node's dynamic peer-certificate object; no native certificate object leaves the helper.
- `socketCipherName(socket): string | null`, `socketAlpnProtocol(socket): string | null` convert Node's cipher object and `false`/`null` ALPN value to text or `null`.
- `checkServerIdentity(hostname, subject, issuer, subjectAltName, validFrom, validTo, fingerprint256): string | null` builds Node's certificate record from the copied strings, calls `tls.checkServerIdentity`, and returns a code-prefixed error text or `null`; the wrapper turns the text into `Error`.
- Typed event helpers taking the native object and a void-returning sink, returning a remover `() => void`: `onSecureConnection`, `onServerListening`, `onServerError`, `onServerClose`, `onSecureConnect`, `onSocketTimeout`, `onSocketDrain`, `onSocketError`, `onSocketClose`. Node's event arguments are one `Unknown[]`; each helper fixes the event name and argument shape. The wrapper starts and observes the returned `Task`; the sink returns `void`.
- Each entry in `tls.rules.json` fixes inputs, `thread: "program"`, `requires: "nothing"`, whether the synchronous Node call can throw and reentry according to actual listener invocation. No caching, state or second TLS implementation; certificate fixtures are generated by test setup, never committed to product paths.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/tls-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
