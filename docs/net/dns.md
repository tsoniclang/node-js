# node:dns

DNS lookups and record resolution. Node's callback forms become `Task` results with the same meanings; no callback is retained. This module owns `LookupAddress`, `LookupOptions`, `MxRecord`, `SrvRecord` and `Resolver`; `node:dns/promises` imports these types from here and does not redeclare them. Lookup and resolution are asynchronous. Server and default-order accessors are synchronous. Only the module performs operating system lookup.

## node:dns

```ts
export class CaaRecord {
    constructor(critical: uint32, tag: string, value: string);
    readonly critical: uint32;
    readonly tag: string;
    readonly value: string;
}
export class NaptrRecord {
    constructor(flags: string, service: string, regexp: string, replacement: string, order: uint32, preference: uint32);
    readonly flags: string;
    readonly service: string;
    readonly regexp: string;
    readonly replacement: string;
    readonly order: uint32;
    readonly preference: uint32;
}
export class SoaRecord {
    constructor(nsname: string, hostmaster: string, serial: uint32, refresh: uint32, retry: uint32, expire: uint32, minttl: uint32);
    readonly nsname: string;
    readonly hostmaster: string;
    readonly serial: uint32;
    readonly refresh: uint32;
    readonly retry: uint32;
    readonly expire: uint32;
    readonly minttl: uint32;
}
export class LookupServiceResult {
    constructor(hostname: string, service: string);
    readonly hostname: string;
    readonly service: string;
}
export class ResolverOptions {
    constructor(timeout: int32, tries: uint32);
    readonly timeout: int32;
    readonly tries: uint32;
}
export class LookupAddress {
    constructor(address: string, family: int32);
    readonly address: string;
    readonly family: int32;
}

export class LookupOptions {
    constructor();
    family: int32 | null;
    hints: uint32 | null;
    order: string | null;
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
    constructor(options: ResolverOptions);
    setLocalAddress(ipv4: string): void;
    setLocalAddress(ipv4: string, ipv6: string): void;
    constructor();
    setServers(servers: string[]): void;
    getServers(): string[];
    cancel(): void;
    resolveCaa(hostname: string): Task<CaaRecord[]>;
    resolveNaptr(hostname: string): Task<NaptrRecord[]>;
    resolveSoa(hostname: string): Task<SoaRecord>;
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
export function resolveCaa(hostname: string): Task<CaaRecord[]>;
export function resolveNaptr(hostname: string): Task<NaptrRecord[]>;
export function resolveSoa(hostname: string): Task<SoaRecord>;
export function lookupService(address: string, port: uint32): Task<LookupServiceResult>;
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
export function resolveCaa(hostname: string): Task<CaaRecord[]>;
export function resolveNaptr(hostname: string): Task<NaptrRecord[]>;
export function resolveSoa(hostname: string): Task<SoaRecord>;
export function lookupService(address: string, port: uint32): Task<LookupServiceResult>;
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

Validation fails through the task for async operations and directly for synchronous ones. Codes include `ERR_INVALID_ARG_TYPE`, `ERR_INVALID_ARG_VALUE` or `ERR_INVALID_IP_ADDRESS`. Task failures preserve the platform code at the start of the text: `ENOTFOUND`, `EAI_AGAIN`, `EAI_FAIL`, `ENODATA`, `ECONNREFUSED`, `ETIMEOUT`, `ECANCELLED`, `ESERVFAIL`, `EREFUSED`, `ERR_INVALID_IP_ADDRESS`.

## omissions

| Name | Reason |
| --- | --- |
| `resolveAny` | heterogeneous record list with different keys per record; a query result with an unknown DNS record type cannot be represented by the closed set of known record classes. Specific resolve operations have a fixed result type. |
| callback signatures on `node:dns` | replaced by `Task` results on every platform; two forms would duplicate semantics. |

## files and tests

Product paths: `src/dns.ts`, `src/dns/promises.ts`; `src/dns.mjs` and `src/dns.rules.json` for results missing from descriptions. Tests under `contract/cases/net/` (`dns-*` for `node:dns`, `dns-promises-*` for `node:dns/promises`):

- `dns-lookup-localhost.ts` / `.out`: `localhost` resolves to an address with family 4 or 6.
- `dns-lookup-all.ts` / `.out`: `lookupAll("localhost")` is non-empty; each family is 4 or 6; order preserved.
- `dns-lookup-options.ts` / `.out`: `family: 4` and `family: 6` filter results; invalid family throws `ERR_INVALID_ARG_VALUE`.
- `dns-not-found.ts` / `.out` (caught code): an invalid name rejects the task with `ENOTFOUND`.
- `dns-invalid-ip.ts` / `.out` (caught code): `setServers` with bad text throws `ERR_INVALID_IP_ADDRESS`.
- `dns-set-order.ts` / `.out`: both allowed order values round-trip; other text throws `ERR_INVALID_ARG_VALUE`.
- `dns-resolver-cancel.ts` / `.out` (caught code): `cancel()` rejects outstanding DNS queries with `ECANCELLED`; a later lookup works.
- `dns-reverse-invalid.ts` / `.out` (caught code): reverse of an invalid IP rejects in the task.
- `dns-resolver-servers.ts` / `.out`: `setServers` then `getServers` round-trips normalized addresses; module-level pair also works.
- `dns-txt-shape.ts` / `.out` (loopback fixture or skip when unavailable): grouping is `string[][]`, not flattened.
- `dns-promises-localhost.ts` / `.out`: promise module lookup and lookupAll return the same typed values.
- `dns-promises-resolver.ts` / `.out`: resolver from `node:dns/promises` is the same type as from `node:dns`; cancel and servers work.

## JavaScript implementation

Both public modules call the same implementation. Use bare dns/promises for exact described types. For omitted tuple or dynamic result forms use a typed native call to the same Promise API. The target performs task conversion.

## ownership and cancellation

All inputs are text, booleans, integers or string arrays copied at the call. All results are owned arrays and value copies; no retained byte buffer and no handle to close. Module-level lookups have no owning handle and are not cancellable; `Resolver.cancel()` cancels the tasks owned by that resolver. Stopping to await a task on JavaScript does not cancel the work; use `Resolver.cancel()`.


### Additional record types

The resolver timeout and retry count apply to DNS queries. Local bind
addresses use the selected IP family. Order is verbatim, ipv4first or
ipv6first. Lookup hints are the host resolver mask. Preserve CAA tag names,
NAPTR order and preference and all SOA integer fields. Cover invalid family,
invalid order, a localhost service lookup, cancellation and synthetic records
through a local DNS fixture. Shared data classes live in src/dns/values.ts.
