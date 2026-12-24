# node:dns

DNS lookups and record resolution. Node's callback forms become `Task` results with the same meanings; no callback is retained. This module owns `LookupAddress`, `LookupOptions`, `MxRecord`, `SrvRecord` and `Resolver`; `node:dns/promises` imports these types from here and does not redeclare them. Every operation is asynchronous; no function blocks the program thread.

## node:dns

```ts
export class LookupAddress {
    constructor(address: string, family: int32);
    readonly address: string;
    readonly family: int32;
}

export class LookupOptions {
    constructor();
    family: int32 | null;
    verbatim: boolean | null;
}

export class MxRecord {
    constructor(priority: int32, exchange: string);
    readonly priority: int32;
    readonly exchange: string;
}

export class SrvRecord {
    constructor(name: string, port: uint32, priority: int32, weight: int32);
    readonly name: string;
    readonly port: uint32;
    readonly priority: int32;
    readonly weight: int32;
}

export class Resolver {
    constructor();
    setServers(servers: string[]): void;
    getServers(): string[];
    cancel(): void;
    lookup(hostname: string): Task<LookupAddress>;
    lookup(hostname: string, options: LookupOptions): Task<LookupAddress>;
    lookupAll(hostname: string): Task<LookupAddress[]>;
    lookupAll(hostname: string, options: LookupOptions): Task<LookupAddress[]>;
    resolve4(hostname: string): Task<string[]>;
    resolve6(hostname: string): Task<string[]>;
    resolveCname(hostname: string): Task<string[]>;
    resolveMx(hostname: string): Task<MxRecord[]>;
    resolveNs(hostname: string): Task<string[]>;
    resolvePtr(hostname: string): Task<string[]>;
    resolveSrv(hostname: string): Task<SrvRecord[]>;
    resolveTxt(hostname: string): Task<string[][]>;
    reverse(ip: string): Task<string[]>;
}

export function lookup(hostname: string): Task<LookupAddress>;
export function lookup(hostname: string, options: LookupOptions): Task<LookupAddress>;
export function lookupAll(hostname: string): Task<LookupAddress[]>;
export function lookupAll(hostname: string, options: LookupOptions): Task<LookupAddress[]>;
export function resolve4(hostname: string): Task<string[]>;
export function resolve6(hostname: string): Task<string[]>;
export function resolveCname(hostname: string): Task<string[]>;
export function resolveMx(hostname: string): Task<MxRecord[]>;
export function resolveNs(hostname: string): Task<string[]>;
export function resolvePtr(hostname: string): Task<string[]>;
export function resolveSrv(hostname: string): Task<SrvRecord[]>;
export function resolveTxt(hostname: string): Task<string[][]>;
export function reverse(ip: string): Task<string[]>;
export function getServers(): string[];
export function setServers(servers: string[]): void;
export function setDefaultResultOrder(order: string): void;
export function getDefaultResultOrder(): string;
```

## node:dns/promises

```ts
export function lookup(hostname: string): Task<LookupAddress>;
export function lookup(hostname: string, options: LookupOptions): Task<LookupAddress>;
export function lookupAll(hostname: string): Task<LookupAddress[]>;
export function lookupAll(hostname: string, options: LookupOptions): Task<LookupAddress[]>;
export function resolve4(hostname: string): Task<string[]>;
export function resolve6(hostname: string): Task<string[]>;
export function resolveCname(hostname: string): Task<string[]>;
export function resolveMx(hostname: string): Task<MxRecord[]>;
export function resolveNs(hostname: string): Task<string[]>;
export function resolvePtr(hostname: string): Task<string[]>;
export function resolveSrv(hostname: string): Task<SrvRecord[]>;
export function resolveTxt(hostname: string): Task<string[][]>;
export function reverse(ip: string): Task<string[]>;
export function getServers(): string[];
export function setServers(servers: string[]): void;
export function setDefaultResultOrder(order: string): void;
export function getDefaultResultOrder(): string;
```

`LookupAddress`, `LookupOptions`, `MxRecord`, `SrvRecord` and `Resolver` are exported by `node:dns/promises` through re-export from `node:dns` (same types, one owner); the module exports the same functions with the same signatures.

## behavior

- `lookup` uses the system resolver (`getaddrinfo`); `lookupAll` returns every matching address in resolver order. `LookupOptions.family` is `4` or `6`; `null` accepts either. `verbatim` selects resolver order versus IPv4-first; `null` uses the current default result order. Other integers fail with `ERR_INVALID_ARG_VALUE`.
- `resolve*` queries DNS directly and does not consult the hosts file. `resolveTxt` returns one array of text chunks per TXT record, preserving grouping; a program joins chunks when one string is needed. `reverse` maps an IP to host names. All results are owned copies; no native address object is returned.
- `Resolver` starts with the system servers. `setServers` validates synchronously and throws `ERR_INVALID_IP_ADDRESS` for an invalid entry; `getServers` returns a copy of normalized entries. `cancel()` rejects every outstanding task created by that resolver with `ECANCELLED` and leaves the resolver usable. Module-level `setServers`/`getServers` configure the shared system resolver list.
- `setDefaultResultOrder` accepts only `"ipv4first"` and `"verbatim"`; any other text throws `ERR_INVALID_ARG_VALUE`. `getDefaultResultOrder` returns the current value.
- Every operation returns a `Task`; failures are in the task, never thrown after the call returns. Input validation (`setServers`, `setDefaultResultOrder`, option values) throws at the call before a task is created.

## errors

Call-time validation throws `ERR_INVALID_ARG_TYPE`, `ERR_INVALID_ARG_VALUE` or `ERR_INVALID_IP_ADDRESS`. Task failures preserve the platform code at the start of the text: `ENOTFOUND`, `EAI_AGAIN`, `EAI_FAIL`, `ENODATA`, `ECONNREFUSED`, `ETIMEOUT`, `ECANCELLED`, `ESERVFAIL`, `EREFUSED`, `ERR_INVALID_IP_ADDRESS`.

## omissions

| Name | Reason |
| --- | --- |
| `resolveAny` | heterogeneous record list with different keys per record; a typed union is not in the language; use the specific `resolve*` functions. |
| `resolveCaa`, `resolveNaptr`, `resolveSoa` | record-specific structures no measured ordinary program uses; additive later. |
| callback signatures on `node:dns` | replaced by `Task` results on every platform; two forms would duplicate semantics. |
| `lookupService`, `getServers` hints constants (`ADDRCONFIG`, `V4MAPPED`, `ALL`), `hints` option | service lookup and hint bit flags are platform resolver diagnostics not used by measured programs; `family` and `verbatim` cover ordinary selection. |
| `Resolver` per-lookup timeout options, `setLocalAddress` | timer and local-bind plumbing outside ordinary lookups. |

## files and tests

Product paths: `src/dns.ts`, `src/dns/promises.ts`; `src/dns.mjs` and `src/dns.rules.json` for results missing from descriptions. Tests under `contract/cases/net/` (`dns-*` for `node:dns`, `dns-promises-*` for `node:dns/promises`):

- `dns-lookup-localhost.ts` / `.out`: `localhost` resolves to an address with family 4 or 6.
- `dns-lookup-all.ts` / `.out`: `lookupAll("localhost")` is non-empty; each family is 4 or 6; order preserved.
- `dns-lookup-options.ts` / `.out`: `family: 4` and `family: 6` filter results; invalid family throws `ERR_INVALID_ARG_VALUE`.
- `dns-not-found.ts` / `.out` (caught code): an invalid name rejects the task with `ENOTFOUND`.
- `dns-invalid-ip.ts` / `.out` (caught code): `setServers` with bad text throws `ERR_INVALID_IP_ADDRESS`.
- `dns-set-order.ts` / `.out`: both allowed order values round-trip; other text throws `ERR_INVALID_ARG_VALUE`.
- `dns-resolver-cancel.ts` / `.out` (caught code): `cancel()` rejects outstanding lookups with `ECANCELLED`; a later lookup works.
- `dns-reverse-invalid.ts` / `.out` (caught code): reverse of an invalid IP rejects in the task.
- `dns-resolver-servers.ts` / `.out`: `setServers` then `getServers` round-trips normalized addresses; module-level pair also works.
- `dns-txt-shape.ts` / `.out` (loopback fixture or skip when unavailable): grouping is `string[][]`, not flattened.
- `dns-promises-localhost.ts` / `.out`: promise module lookup and lookupAll return the same typed values.
- `dns-promises-resolver.ts` / `.out`: resolver from `node:dns/promises` is the same type as from `node:dns`; cancel and servers work.

## JavaScript implementation

Both public modules call the same implementation. Use bare dns/promises for exact described types. For omitted tuple or dynamic result forms use a typed native call to the same Promise API. The target performs task conversion.

## ownership and cancellation

All inputs are text, booleans, integers or string arrays copied at the call. All results are owned arrays and value copies; no retained byte buffer and no handle to close. Module-level lookups have no owning handle and are not cancellable; `Resolver.cancel()` cancels the tasks owned by that resolver. Stopping to await a task on JavaScript does not cancel the work; use `Resolver.cancel()`.
