# Scope

These are the implemented declarations. [The design](HLD.md) records proposed additions and omissions.

## node:path

    export class ParsedPath { constructor(root: string, dir: string, base: string, ext: string, name: string); readonly root: string; readonly dir: string; readonly base: string; readonly ext: string; readonly name: string }
    export function basename(path: string): string;
    export function basename(path: string, suffix: string): string;
    export function delimiter(): string;
    export function dirname(path: string): string;
    export function extname(path: string): string;
    export function format(path: ParsedPath): string;
    export function isAbsolute(path: string): boolean;
    export function join(a: string, …): string;                 // 1 to 8 inputs
    export function matchesGlob(path: string, pattern: string): boolean;
    export function normalize(path: string): string;
    export function parse(path: string): ParsedPath;
    export function relative(from: string, to: string): string;
    export function resolve(a: string, …): string;              // 1 to 8 inputs
    export function sep(): string;
    export function toNamespacedPath(path: string): string;

## node:path/posix

    export class ParsedPath { constructor(root: string, dir: string, base: string, ext: string, name: string); readonly root: string; readonly dir: string; readonly base: string; readonly ext: string; readonly name: string }
    export function basename(path: string): string;
    export function basename(path: string, suffix: string): string;
    export function delimiter(): string;
    export function dirname(path: string): string;
    export function extname(path: string): string;
    export function format(path: ParsedPath): string;
    export function isAbsolute(path: string): boolean;
    export function matchesGlob(path: string, pattern: string): boolean;
    export function normalize(path: string): string;
    export function parse(path: string): ParsedPath;
    export function relative(from: string, to: string): string;
    export function sep(): string;
    export function toNamespacedPath(path: string): string;

## node:path/win32

    export class ParsedPath { constructor(root: string, dir: string, base: string, ext: string, name: string); readonly root: string; readonly dir: string; readonly base: string; readonly ext: string; readonly name: string }
    export function basename(path: string): string;
    export function basename(path: string, suffix: string): string;
    export function delimiter(): string;
    export function dirname(path: string): string;
    export function extname(path: string): string;
    export function format(path: ParsedPath): string;
    export function isAbsolute(path: string): boolean;
    export function matchesGlob(path: string, pattern: string): boolean;
    export function normalize(path: string): string;
    export function parse(path: string): ParsedPath;
    export function relative(from: string, to: string): string;
    export function sep(): string;
    export function toNamespacedPath(path: string): string;

## node:os

    export class CpuInfo { constructor(model: string, speedMhz: uint32, timesUserMs: float64, timesNiceMs: float64, timesSysMs: float64, timesIdleMs: float64, timesIrqMs: float64); readonly model: string; readonly speedMhz: uint32; readonly timesUserMs: float64; readonly timesNiceMs: float64; readonly timesSysMs: float64; readonly timesIdleMs: float64; readonly timesIrqMs: float64 }
    export class NetworkAddress { constructor(address: string, netmask: string, family: string, mac: string, internal: boolean, scopeId: uint32 | null); readonly address: string; readonly netmask: string; readonly family: string; readonly mac: string; readonly internal: boolean; readonly scopeId: uint32 | null }
    export class NetworkInterface { constructor(name: string, addresses: owned<NetworkAddress[]>); readonly name: string; readonly addresses: NetworkAddress[] }
    export class UserInfo { constructor(username: string, uid: int32, gid: int32, shell: string | null, homedir: string); readonly username: string; readonly uid: int32; readonly gid: int32; readonly shell: string | null; readonly homedir: string }
    export class OsConstants { constructor(signals: owned<Map<string, int32>>, errno: owned<Map<string, int32>>, priority: owned<Map<string, int32>>); readonly signals: Map<string, int32>; readonly errno: Map<string, int32>; readonly priority: Map<string, int32> }
    export function EOL(): string;
    export function arch(): string;
    export function availableParallelism(): uint32;
    export function cpus(): CpuInfo[];
    export function devNull(): string;
    export function endianness(): string;
    export function freemem(): int64;
    export function getPriority(): int32;
    export function getPriority(pid: int32): int32;
    export function setPriority(priority: int32): void;
    export function setPriority(pid: int32, priority: int32): void;
    export function homedir(): string;
    export function hostname(): string;
    export function loadavg(): float64[];
    export function machine(): string;
    export function networkInterfaces(): NetworkInterface[];
    export function platform(): string;
    export function release(): string;
    export function tmpdir(): string;
    export function totalmem(): int64;
    export function type(): string;
    export function uptime(): float64;
    export function userInfo(): UserInfo;
    export function version(): string;
    export function constants(): OsConstants;

## node:assert

    export function assert(value: boolean): void;
    export function assert(value: boolean, message: string | null): void;
    export function ok(value: boolean): void;
    export function ok(value: boolean, message: string | null): void;
    export function equal(actual: int32, expected: int32): void;
    export function equal(actual: int32, expected: int32, message: string | null): void;
    export function equal(actual: string, expected: string): void;
    export function equal(actual: string, expected: string, message: string | null): void;
    export function equal(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function equal(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function notEqual(actual: string, expected: string): void;
    export function notEqual(actual: string, expected: string, message: string | null): void;
    export function strictEqual(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function strictEqual(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function strictEqual(actual: string, expected: string): void;
    export function strictEqual(actual: string, expected: string, message: string | null): void;
    export function strictEqual(actual: int32, expected: int32): void;
    export function strictEqual(actual: int32, expected: int32, message: string | null): void;
    export function notStrictEqual(actual: string, expected: string): void;
    export function notStrictEqual(actual: string, expected: string, message: string | null): void;
    export function deepStrictEqual(actual: string, expected: string): void;
    export function deepStrictEqual(actual: string, expected: string, message: string | null): void;
    export function deepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function deepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function notDeepStrictEqual(actual: string, expected: string): void;
    export function notDeepStrictEqual(actual: string, expected: string, message: string | null): void;
    export function match(actual: string, pattern: string): void;
    export function match(actual: string, pattern: string, message: string | null): void;
    export function doesNotMatch(actual: string, pattern: string): void;
    export function doesNotMatch(actual: string, pattern: string, message: string | null): void;
    export function throws(callback: () => void): void;
    export function throws(callback: () => void, message: string | null): void;
    export function throwsCode(callback: () => void, code: string): void;
    export function throwsCode(callback: () => void, code: string, message: string | null): void;
    export function doesNotThrow(callback: () => void): void;
    export function doesNotThrow(callback: () => void, message: string | null): void;
    export function rejects(callback: owned<() => Task<void>>): Task<void>;
    export function rejects(callback: owned<() => Task<void>>, message: string | null): Task<void>;
    export function rejectsCode(callback: owned<() => Task<void>>, code: string): Task<void>;
    export function rejectsCode(callback: owned<() => Task<void>>, code: string, message: string | null): Task<void>;
    export function doesNotReject(callback: owned<() => Task<void>>): Task<void>;
    export function doesNotReject(callback: owned<() => Task<void>>, message: string | null): Task<void>;
    export function fail(): never;
    export function fail(message: string | null): never;
    export function ifError(error: string | null): void;

## node:assert/strict

    export function assert(value: boolean): void;
    export function assert(value: boolean, message: string | null): void;
    export function ok(value: boolean): void;
    export function ok(value: boolean, message: string | null): void;
    export function equal(actual: int32, expected: int32): void;
    export function equal(actual: int32, expected: int32, message: string | null): void;
    export function equal(actual: string, expected: string): void;
    export function equal(actual: string, expected: string, message: string | null): void;
    export function equal(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function equal(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function notEqual(actual: string, expected: string): void;
    export function notEqual(actual: string, expected: string, message: string | null): void;
    export function strictEqual(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function strictEqual(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function strictEqual(actual: string, expected: string): void;
    export function strictEqual(actual: string, expected: string, message: string | null): void;
    export function strictEqual(actual: int32, expected: int32): void;
    export function strictEqual(actual: int32, expected: int32, message: string | null): void;
    export function notStrictEqual(actual: string, expected: string): void;
    export function notStrictEqual(actual: string, expected: string, message: string | null): void;
    export function deepStrictEqual(actual: string, expected: string): void;
    export function deepStrictEqual(actual: string, expected: string, message: string | null): void;
    export function deepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function deepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function notDeepStrictEqual(actual: string, expected: string): void;
    export function notDeepStrictEqual(actual: string, expected: string, message: string | null): void;
    export function deepEqual(actual: string, expected: string): void;
    export function deepEqual(actual: string, expected: string, message: string | null): void;
    export function deepEqual(actual: Slice<uint8>, expected: Slice<uint8>): void;
    export function deepEqual(actual: Slice<uint8>, expected: Slice<uint8>, message: string | null): void;
    export function notDeepEqual(actual: string, expected: string): void;
    export function notDeepEqual(actual: string, expected: string, message: string | null): void;
    export function match(actual: string, pattern: string): void;
    export function match(actual: string, pattern: string, message: string | null): void;
    export function doesNotMatch(actual: string, pattern: string): void;
    export function doesNotMatch(actual: string, pattern: string, message: string | null): void;
    export function throws(callback: () => void): void;
    export function throws(callback: () => void, message: string | null): void;
    export function throwsCode(callback: () => void, code: string): void;
    export function throwsCode(callback: () => void, code: string, message: string | null): void;
    export function doesNotThrow(callback: () => void): void;
    export function doesNotThrow(callback: () => void, message: string | null): void;
    export function rejects(callback: owned<() => Task<void>>): Task<void>;
    export function rejects(callback: owned<() => Task<void>>, message: string | null): Task<void>;
    export function rejectsCode(callback: owned<() => Task<void>>, code: string): Task<void>;
    export function rejectsCode(callback: owned<() => Task<void>>, code: string, message: string | null): Task<void>;
    export function doesNotReject(callback: owned<() => Task<void>>): Task<void>;
    export function doesNotReject(callback: owned<() => Task<void>>, message: string | null): Task<void>;
    export function fail(): never;
    export function fail(message: string | null): never;
    export function ifError(error: string | null): void;

## node:querystring

    export class QueryEntry implements Copyable { constructor(name: string, value: string); readonly name: string; readonly value: string }
    export class QueryString { constructor(entries: Slice<QueryEntry>); get(name: string): string | null; getAll(name: string): string[]; has(name: string): boolean; names(): string[]; entries(): QueryEntry[]; size(): uint32; toString(): string }
    export class ParseOptions { constructor(); maxKeys: uint32 | null; decodeURIComponent: boolean | null }
    export class StringifyOptions { constructor(); encodeURIComponent: boolean | null }
    export function parse(text: string): QueryString;
    export function parse(text: string, options: ParseOptions): QueryString;
    export function stringify(query: QueryString): string;
    export function stringify(query: QueryString, options: StringifyOptions): string;
    export function escape(text: string): string;
    export function unescape(text: string): string;

## node:string_decoder

    export class StringDecoder { constructor(); constructor(encoding: string); write(this: mut<StringDecoder>, data: Slice<uint8>): string; end(this: mut<StringDecoder>): string; end(this: mut<StringDecoder>, data: Slice<uint8>): string }

## node:dns

    export class CaaRecord { constructor(critical: uint32, tag: string, value: string); readonly critical: uint32; readonly tag: string; readonly value: string }
    export class NaptrRecord { constructor(flags: string, service: string, regexp: string, replacement: string, order: uint32, preference: uint32); readonly flags: string; readonly service: string; readonly regexp: string; readonly replacement: string; readonly order: uint32; readonly preference: uint32 }
    export class SoaRecord { constructor(nsname: string, hostmaster: string, serial: uint32, refresh: uint32, retry: uint32, expire: uint32, minttl: uint32); readonly nsname: string; readonly hostmaster: string; readonly serial: uint32; readonly refresh: uint32; readonly retry: uint32; readonly expire: uint32; readonly minttl: uint32 }
    export class LookupServiceResult { constructor(hostname: string, service: string); readonly hostname: string; readonly service: string }
    export class ResolverOptions { constructor(timeout: int32, tries: uint32); readonly timeout: int32; readonly tries: uint32 }
    export class LookupAddress { constructor(address: string, family: int32); readonly address: string; readonly family: int32 }
    export class LookupOptions { constructor(); family: int32 | null; hints: uint32 | null; order: string | null; verbatim: boolean | null }
    export class MxRecord { constructor(priority: int32, exchange: string); readonly priority: int32; readonly exchange: string }
    export class SrvRecord { constructor(name: string, port: uint32, priority: int32, weight: int32); readonly name: string; readonly port: uint32; readonly priority: int32; readonly weight: int32 }
    export class AnyARecord { constructor(address: string, ttl: uint32); readonly type: string; readonly address: string; readonly ttl: uint32 }
    export class AnyAaaaRecord { constructor(address: string, ttl: uint32); readonly type: string; readonly address: string; readonly ttl: uint32 }
    export class AnyCnameRecord { constructor(value: string); readonly type: string; readonly value: string }
    export class AnyMxRecord { constructor(exchange: string, priority: int32); readonly type: string; readonly exchange: string; readonly priority: int32 }
    export class AnyNaptrRecord { constructor(flags: string, service: string, regexp: string, replacement: string, order: uint32, preference: uint32); readonly type: string; readonly flags: string; readonly service: string; readonly regexp: string; readonly replacement: string; readonly order: uint32; readonly preference: uint32 }
    export class AnyNsRecord { constructor(value: string); readonly type: string; readonly value: string }
    export class AnyPtrRecord { constructor(value: string); readonly type: string; readonly value: string }
    export class AnySoaRecord { constructor(nsname: string, hostmaster: string, serial: uint32, refresh: uint32, retry: uint32, expire: uint32, minttl: uint32); readonly type: string; readonly nsname: string; readonly hostmaster: string; readonly serial: uint32; readonly refresh: uint32; readonly retry: uint32; readonly expire: uint32; readonly minttl: uint32 }
    export class AnySrvRecord { constructor(name: string, port: uint32, priority: int32, weight: int32); readonly type: string; readonly name: string; readonly port: uint32; readonly priority: int32; readonly weight: int32 }
    export class AnyTxtRecord { constructor(entries: string[]); readonly type: string; readonly entries: string[] }
    export class AnyCaaRecord { constructor(critical: uint32, tag: string, value: string); readonly type: string; readonly critical: uint32; readonly tag: string; readonly value: string }
    export class TlsaRecord { constructor(certUsage: uint32, selector: uint32, match: uint32, data: owned<uint8[]>); readonly certUsage: uint32; readonly selector: uint32; readonly match: uint32; readonly data: uint8[] }
    export class AnyTlsaRecord { readonly type: string; constructor(certUsage: uint32, selector: uint32, match: uint32, data: owned<uint8[]>); readonly certUsage: uint32; readonly selector: uint32; readonly match: uint32; readonly data: uint8[] }
    export type AnyRecord = AnyTlsaRecord | AnyARecord | AnyAaaaRecord | AnyCaaRecord | AnyCnameRecord | AnyMxRecord | AnyNaptrRecord | AnyNsRecord | AnyPtrRecord | AnySoaRecord | AnySrvRecord | AnyTxtRecord;
    export class Resolver { constructor(); constructor(options: ResolverOptions); setLocalAddress(ipv4: string): void; setLocalAddress(ipv4: string, ipv6: string): void; setServers(servers: string[]): void; getServers(): string[]; cancel(): void; resolveCaa(hostname: string): Task<CaaRecord[]>; resolveNaptr(hostname: string): Task<NaptrRecord[]>; resolveTlsa(hostname: string): Task<TlsaRecord[]>; resolveSoa(hostname: string): Task<SoaRecord>; resolveAny(hostname: string): Task<AnyRecord[]>; resolve4(hostname: string): Task<string[]>; resolve6(hostname: string): Task<string[]>; resolveCname(hostname: string): Task<string[]>; resolveMx(hostname: string): Task<MxRecord[]>; resolveNs(hostname: string): Task<string[]>; resolvePtr(hostname: string): Task<string[]>; resolveSrv(hostname: string): Task<SrvRecord[]>; resolveTxt(hostname: string): Task<string[][]>; reverse(ip: string): Task<string[]> }
    export function lookup(hostname: string): Task<LookupAddress>;
    export function lookup(hostname: string, options: LookupOptions): Task<LookupAddress>;
    export function lookupAll(hostname: string): Task<LookupAddress[]>;
    export function lookupAll(hostname: string, options: LookupOptions): Task<LookupAddress[]>;
    export function resolveCaa(hostname: string): Task<CaaRecord[]>;
    export function resolveNaptr(hostname: string): Task<NaptrRecord[]>;
    export function resolveTlsa(hostname: string): Task<TlsaRecord[]>;
    export function resolveSoa(hostname: string): Task<SoaRecord>;
    export function resolveAny(hostname: string): Task<AnyRecord[]>;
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

## node:dns/promises

    export * from "node:dns";

## node:events

    export class EventSubscription { constructor(remove: owned<() => void>); close(): void; isClosed(): boolean }
    export class EventEmitter<T extends Copyable> { constructor(); on(event: string, listener: owned<(value: T) => void>): origins<EventSubscription, listener>; addListener(event: string, listener: owned<(value: T) => void>): origins<EventSubscription, listener>; once(event: string, listener: owned<(value: T) => void>): origins<EventSubscription, listener>; prependListener(event: string, listener: owned<(value: T) => void>): origins<EventSubscription, listener>; prependOnceListener(event: string, listener: owned<(value: T) => void>): origins<EventSubscription, listener>; onError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener>; emit(event: string, value: T): boolean; emitError(error: Error): boolean; removeAllListeners(): void; removeAllListeners(event: string | null): void; listenerCount(event: string): uint32; eventNames(): string[]; getMaxListeners(): uint32; setMaxListeners(count: uint32): void }
    export function once<T extends Copyable>(emitter: EventEmitter<T>, event: string): Task<T>;
    export function on<T extends Copyable>(emitter: EventEmitter<T>, event: string): AsyncSequence<T>;
    export function listenerCount<T extends Copyable>(emitter: EventEmitter<T>, event: string): uint32;
    export function eventNames<T extends Copyable>(emitter: EventEmitter<T>): string[];
    export function getMaxListeners<T extends Copyable>(emitter: EventEmitter<T>): uint32;
    export function setMaxListeners<T extends Copyable>(emitter: EventEmitter<T>, count: uint32): void;
    export function defaultMaxListeners(): uint32;

## node:stream

    export interface ReadableSource { read(): Task<uint8[] | null>; close(): void }
    export interface WritableSink { write(data: owned<uint8[]>): Task<void>; end(): Task<void>; close(): void }
    export interface StreamCompletion { finished(): Task<void> }
    export interface StreamStage { read(): Task<uint8[] | null>; write(data: owned<uint8[]>): Task<void>; end(): Task<void>; close(): void }
    export class Readable implements ReadableSource, StreamCompletion, Copyable { constructor(source: owned<AsyncSequence<uint8[]>>); constructor(source: owned<ReadableSource>); isDisturbed(): boolean; static from(source: owned<AsyncSequence<uint8[]>>): Readable; static from(source: owned<Sequence<uint8[]>>): Readable; static from(data: owned<uint8[]>): Readable; static from(text: string): Readable; read(): Task<uint8[] | null>; values(): AsyncSequence<uint8[]>; pipe(destination: owned<WritableSink>): Task<void>; finished(): Task<void>; close(): void; isClosed(): boolean }
    export class Writable implements WritableSink, StreamCompletion, Copyable { constructor(sink: owned<WritableSink>); write(data: owned<uint8[]>): Task<void>; write(data: string): Task<void>; end(): Task<void>; finished(): Task<void>; close(): void; isClosed(): boolean }
    export class Duplex implements ReadableSource, WritableSink, StreamStage, StreamCompletion, Copyable { constructor(reader: owned<ReadableSource>, writer: owned<WritableSink>); read(): Task<uint8[] | null>; values(): AsyncSequence<uint8[]>; write(data: owned<uint8[]>): Task<void>; write(data: string): Task<void>; end(): Task<void>; finished(): Task<void>; close(): void; isClosed(): boolean }
    export class Transform implements ReadableSource, WritableSink, StreamStage, StreamCompletion, Copyable { constructor(duplex: owned<Duplex>); constructor(transform: owned<(chunk: owned<uint8[]>) => Task<uint8[]>>); constructor(transform: owned<(chunk: owned<uint8[]>) => Task<uint8[]>>, flush: owned<() => Task<uint8[]>>); read(): Task<uint8[] | null>; values(): AsyncSequence<uint8[]>; write(data: owned<uint8[]>): Task<void>; write(data: string): Task<void>; end(): Task<void>; finished(): Task<void>; close(): void; isClosed(): boolean }
    export class PassThrough implements ReadableSource, WritableSink, StreamStage, StreamCompletion, Copyable { constructor(); read(): Task<uint8[] | null>; values(): AsyncSequence<uint8[]>; write(data: owned<uint8[]>): Task<void>; write(data: string): Task<void>; end(): Task<void>; finished(): Task<void>; close(): void; isClosed(): boolean }
    export function pipeline(source: owned<ReadableSource>, destination: owned<WritableSink>): Task<void>;
    export function pipeline(source: owned<ReadableSource>, stage: owned<StreamStage>, destination: owned<WritableSink>): Task<void>;
    export function pipeline(source: owned<ReadableSource>, stages: owned<StreamStage[]>, destination: owned<WritableSink>): Task<void>;
    export function finished(stream: owned<StreamCompletion>): Task<void>;
    export function getDefaultHighWaterMark(objectMode: boolean): uint32;
    export function setDefaultHighWaterMark(objectMode: boolean, value: uint32): void;
    export function isDisturbed(stream: Readable): boolean;

## node:stream/promises

    export function pipeline(source: owned<ReadableSource>, destination: owned<WritableSink>): Task<void>;
    export function pipeline(source: owned<ReadableSource>, stage: owned<StreamStage>, destination: owned<WritableSink>): Task<void>;
    export function pipeline(source: owned<ReadableSource>, stages: owned<StreamStage[]>, destination: owned<WritableSink>): Task<void>;
    export function finished(stream: owned<StreamCompletion>): Task<void>;

## node:stream/consumers

    export function bytes(source: owned<ReadableSource>): Task<uint8[]>;
    export function text(source: owned<ReadableSource>): Task<string>;
    export function text(source: owned<ReadableSource>, encoding: string): Task<string>;

## node:net

    export class AddressInfo { constructor(address: string, family: string, port: uint32); readonly address: string; readonly family: string; readonly port: uint32 }
    export class SocketAddress { constructor(); constructor(address: string, family: string, port: uint32, flowlabel: uint32); readonly address: string; readonly family: string; readonly port: uint32; readonly flowlabel: uint32 }
    export class ConnectOptions { constructor(host: string, port: uint32); host: string; port: uint32; localAddress: string | null; localPort: uint32 | null; family: int32 | null; autoSelectFamily: boolean | null; autoSelectFamilyAttemptTimeout: uint32 | null }
    export class BlockList { constructor(); addAddress(this: mut<BlockList>, address: string, type: string): void; addAddress(this: mut<BlockList>, address: string): void; addSubnet(this: mut<BlockList>, network: string, prefixLength: int32, type: string): void; addSubnet(this: mut<BlockList>, network: string, prefixLength: int32): void; addRange(this: mut<BlockList>, start: string, end: string, type: string): void; addRange(this: mut<BlockList>, start: string, end: string): void; check(address: string, type: string): boolean; check(address: string): boolean; check(address: SocketAddress, type: string): boolean; check(address: SocketAddress): boolean; rules(): string[] }
    export class ServerOptions { constructor(); allowHalfOpen: boolean | null; pauseOnConnect: boolean | null; keepAlive: boolean | null; keepAliveInitialDelay: uint32 | null }
    export class Server { constructor(handle: owned<ServerHandle>); listen(port: uint32, host: string): Task<AddressInfo>; listen(port: uint32): Task<AddressInfo>; listenPath(path: string): Task<void>; address(): AddressInfo | null; close(): Task<void>; getConnections(): Task<uint32>; maxConnections(): int32; setMaxConnections(value: int32): void; onConnection(handler: owned<(socket: owned<Socket>) => Task<void>>): origins<EventSubscription, handler>; onListening(handler: owned<() => void>): origins<EventSubscription, handler>; onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler>; onClose(handler: owned<() => void>): origins<EventSubscription, handler> }
    export class Socket implements ReadableSource, WritableSink, StreamStage, StreamCompletion { constructor(handle: owned<SocketHandle>); connect(options: ConnectOptions): Task<void>; connect(port: uint32, host: string): Task<void>; connectPath(path: string): Task<void>; read(): Task<uint8[] | null>; readText(): Task<string | null>; write(data: owned<uint8[]>): Task<void>; write(data: string): Task<void>; end(): Task<void>; end(data: string): Task<void>; end(data: owned<uint8[]>): Task<void>; close(): void; resetAndDestroy(): void; pause(): void; resume(): void; setNoDelay(noDelay: boolean): void; setKeepAlive(enable: boolean, initialDelay: uint32): void; setTimeout(milliseconds: uint32): void; isConnected(): boolean; isDestroyed(): boolean; remoteAddress(): AddressInfo | null; localAddress(): AddressInfo | null; bytesRead(): int64; bytesWritten(): int64; ref(): void; unref(): void; onConnect(handler: owned<() => Task<void>>): origins<EventSubscription, handler>; onTimeout(handler: owned<() => Task<void>>): origins<EventSubscription, handler>; onDrain(handler: owned<() => Task<void>>): origins<EventSubscription, handler>; onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler>; onClose(handler: owned<(hadError: boolean) => void>): origins<EventSubscription, handler>; values(): AsyncSequence<uint8[]>; finished(): Task<void> }
    export function createServer(options: ServerOptions, connectionListener: owned<(socket: owned<Socket>) => Task<void>>): Server;
    export function createServer(options: ServerOptions): Server;
    export function createServer(connectionListener: owned<(socket: owned<Socket>) => Task<void>>): Server;
    export function createServer(): Server;
    export function connect(options: ConnectOptions): Task<Socket>;
    export function connect(port: uint32, host: string): Task<Socket>;
    export function connectPath(path: string): Task<Socket>;
    export function createConnection(options: ConnectOptions): Task<Socket>;
    export function createConnection(port: uint32, host: string): Task<Socket>;
    export function createConnection(path: string): Task<Socket>;
    export function getDefaultAutoSelectFamily(): boolean;
    export function setDefaultAutoSelectFamily(value: boolean): void;
    export function getDefaultAutoSelectFamilyAttemptTimeout(): uint32;
    export function setDefaultAutoSelectFamilyAttemptTimeout(milliseconds: uint32): void;
    export function isIP(input: string): int32;
    export function isIPv4(input: string): boolean;
    export function isIPv6(input: string): boolean;

## node:zlib

    export class ZlibOptions { constructor(); level: int32 | null; strategy: string | null; windowBits: int32 | null; memLevel: int32 | null; chunkSize: uint32 | null; finishFlush: int32 | null; flush: int32 | null; dictionary: uint8[] | null; maxOutputLength: int64 | null }
    export class BrotliOptions { constructor(); quality: int32 | null; windowBits: int32 | null; mode: string | null; chunkSize: uint32 | null; maxOutputLength: int64 | null }
    export class ZstdOptions { constructor(); level: int32 | null; chunkSize: uint32 | null; maxOutputLength: int64 | null }
    export function gzipSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function gzipSync(data: Slice<uint8>): uint8[];
    export function gunzipSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function gunzipSync(data: Slice<uint8>): uint8[];
    export function deflateSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function deflateSync(data: Slice<uint8>): uint8[];
    export function inflateSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function inflateSync(data: Slice<uint8>): uint8[];
    export function deflateRawSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function deflateRawSync(data: Slice<uint8>): uint8[];
    export function inflateRawSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function inflateRawSync(data: Slice<uint8>): uint8[];
    export function unzipSync(data: Slice<uint8>, options: ZlibOptions): uint8[];
    export function unzipSync(data: Slice<uint8>): uint8[];
    export function brotliCompressSync(data: Slice<uint8>, options: BrotliOptions): uint8[];
    export function brotliCompressSync(data: Slice<uint8>): uint8[];
    export function brotliDecompressSync(data: Slice<uint8>, options: BrotliOptions): uint8[];
    export function brotliDecompressSync(data: Slice<uint8>): uint8[];
    export function zstdCompressSync(data: Slice<uint8>, options: ZstdOptions): uint8[];
    export function zstdCompressSync(data: Slice<uint8>): uint8[];
    export function zstdDecompressSync(data: Slice<uint8>, options: ZstdOptions): uint8[];
    export function zstdDecompressSync(data: Slice<uint8>): uint8[];
    export function gzip(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function gzip(data: owned<uint8[]>): Task<uint8[]>;
    export function gunzip(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function gunzip(data: owned<uint8[]>): Task<uint8[]>;
    export function deflate(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function deflate(data: owned<uint8[]>): Task<uint8[]>;
    export function inflate(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function inflate(data: owned<uint8[]>): Task<uint8[]>;
    export function deflateRaw(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function deflateRaw(data: owned<uint8[]>): Task<uint8[]>;
    export function inflateRaw(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function inflateRaw(data: owned<uint8[]>): Task<uint8[]>;
    export function unzip(data: owned<uint8[]>, options: ZlibOptions): Task<uint8[]>;
    export function unzip(data: owned<uint8[]>): Task<uint8[]>;
    export function brotliCompress(data: owned<uint8[]>, options: BrotliOptions): Task<uint8[]>;
    export function brotliCompress(data: owned<uint8[]>): Task<uint8[]>;
    export function brotliDecompress(data: owned<uint8[]>, options: BrotliOptions): Task<uint8[]>;
    export function brotliDecompress(data: owned<uint8[]>): Task<uint8[]>;
    export function zstdCompress(data: owned<uint8[]>, options: ZstdOptions): Task<uint8[]>;
    export function zstdCompress(data: owned<uint8[]>): Task<uint8[]>;
    export function zstdDecompress(data: owned<uint8[]>, options: ZstdOptions): Task<uint8[]>;
    export function zstdDecompress(data: owned<uint8[]>): Task<uint8[]>;
    export function createGzip(options: ZlibOptions): Transform;
    export function createGzip(): Transform;
    export function createGunzip(options: ZlibOptions): Transform;
    export function createGunzip(): Transform;
    export function createDeflate(options: ZlibOptions): Transform;
    export function createDeflate(): Transform;
    export function createInflate(options: ZlibOptions): Transform;
    export function createInflate(): Transform;
    export function createDeflateRaw(options: ZlibOptions): Transform;
    export function createDeflateRaw(): Transform;
    export function createInflateRaw(options: ZlibOptions): Transform;
    export function createInflateRaw(): Transform;
    export function createUnzip(options: ZlibOptions): Transform;
    export function createUnzip(): Transform;
    export function createBrotliCompress(options: BrotliOptions): Transform;
    export function createBrotliCompress(): Transform;
    export function createBrotliDecompress(options: BrotliOptions): Transform;
    export function createBrotliDecompress(): Transform;
    export function createZstdCompress(options: ZstdOptions): Transform;
    export function createZstdCompress(): Transform;
    export function createZstdDecompress(options: ZstdOptions): Transform;
    export function createZstdDecompress(): Transform;
    export function crc32(data: Slice<uint8>): uint32;
    export function crc32(data: Slice<uint8>, value: uint32): uint32;

## node:buffer

    export class Buffer { static alloc(size: uint32, fill: uint8): uint8[]; static alloc(size: uint32): uint8[]; static from(text: string, encoding: string): uint8[]; static from(text: string): uint8[]; static from(data: Slice<uint8>): uint8[]; static byteLength(text: string, encoding: string): uint32; static byteLength(text: string): uint32; static concat(chunks: Slice<uint8[]>): uint8[]; static compare(a: Slice<uint8>, b: Slice<uint8>): int32; static equals(a: Slice<uint8>, b: Slice<uint8>): boolean }
    export function isAscii(data: Slice<uint8>): boolean;
    export function isUtf8(data: Slice<uint8>): boolean;
    export function transcode(source: Slice<uint8>, from: string, to: string): uint8[];
    export function maxLength(): uint64;
    export function stringMaxLength(): uint32;

## node:process

    export class WriteStream { constructor(error: boolean); write(text: string): void }
    export function argv(): string[];
    export function cwd(): string;
    export function env(name: string): string | null;
    export function exit(code: int32): never;
    export function pid(): int32;
    export function platform(): string;
    export function stderr(): WriteStream;
    export function stdout(): WriteStream;

## node:fs

    export class MakeDirectoryOptions { constructor(); recursive: boolean | null }
    export class RmOptions { constructor(); force: boolean | null; recursive: boolean | null }
    export class Stats { constructor(size: int64, mtimeMs: float64, file: boolean, folder: boolean, link: boolean); readonly size: int64; readonly mtimeMs: float64; isFile(): boolean; isDirectory(): boolean; isSymbolicLink(): boolean }
    export function appendFileSync(path: string, data: string): void;
    export function copyFileSync(from: string, to: string): void;
    export function existsSync(path: string): boolean;
    export function lstatSync(path: string): Stats;
    export function mkdirSync(path: string): void;
    export function mkdirSync(path: string, options: MakeDirectoryOptions): void;
    export function mkdtempSync(prefix: string): string;
    export function readFileSync(path: string): uint8[];
    export function readFileSync(path: string, encoding: string): string;
    export function readdirSync(path: string): string[];          // in no fixed order
    export function realpathSync(path: string): string;
    export function renameSync(from: string, to: string): void;
    export function rmSync(path: string): void;
    export function rmSync(path: string, options: RmOptions): void;
    export function statSync(path: string): Stats;
    export function symlinkSync(target: string, path: string): void;
    export function unlinkSync(path: string): void;
    export function writeFileSync(path: string, data: string): void;
    export function writeFileSync(path: string, data: Slice<uint8>): void;

## node:crypto

    export function hash(algorithm: string, data: string): string;          // hex in small letters
    export function hash(algorithm: string, data: Slice<uint8>): string;
    export function randomBytes(count: uint32): uint8[];
    export function randomUUID(): string;

`algorithm` is `md5`, `sha1`, `sha256`, `sha384` or `sha512`. Any other text is an error with `ERR_INVALID_ARG_VALUE`.

## node:fs/promises

    export function copyFile(from: string, to: string): Task<void>;
    export function mkdir(path: string): Task<void>;
    export function mkdir(path: string, options: MakeDirectoryOptions): Task<void>;
    export function mkdtemp(prefix: string): Task<string>;
    export function readFile(path: string): Task<uint8[]>;
    export function readFile(path: string, encoding: string): Task<string>;
    export function readdir(path: string): Task<string[]>;         // in no fixed order
    export function rename(from: string, to: string): Task<void>;
    export function rm(path: string): Task<void>;
    export function rm(path: string, options: RmOptions): Task<void>;
    export function stat(path: string): Task<Stats>;
    export function unlink(path: string): Task<void>;
    export function writeFile(path: string, data: string): Task<void>;
    export function writeFile(path: string, data: owned<uint8[]>): Task<void>;

These are the functions of `node:fs` with `Sync`, with the result as a `Task`. The classes `MakeDirectoryOptions`, `RmOptions` and `Stats` are those of `node:fs`.

## node:timers/promises

    export function setTimeout(milliseconds: uint32): Task<void>;

## Differences from Node that are not in the table of the design

| Function | Difference | Reason |
| --- | --- | --- |
| `hash` | bytes can be a slice, and the result is always hex | the program that needs it, and one result |
| `readFileSync(path, encoding)` | only `"utf8"`; bytes that are not UTF-8 become U+FFFD, as in Node | a program that has to know reads bytes and decodes them itself |

## Boundary of the portable library

The following groups cover the other public built-ins of Node 26.13.1.
These exclusions concern the portable interface. A platform-specific program
can use its platform directly, including a native file for a prefix-only name.

| Modules | Reason |
| --- | --- |
| async_hooks, diagnostics_channel, trace_events | Observe and manipulate the Node async resource graph, named channels with arbitrary JS values or Node tracing. A portable task has no Node resource identity. |
| cluster | Coordinates Node processes with the Node IPC and server handle protocol. Ordinary processes and sockets have their own typed modules. |
| module, repl, vm, v8, inspector, inspector/promises | Require the JS loader, evaluator, heap or debugger. The public form has no JS contexts, scripts, remote objects or module records. |
| domain, sys, constants, punycode | Legacy error domains depend on Node execution context. The other three duplicate util, per-module constants or URL domain conversion. |
| wasi, node:ffi, node:sea | Hosting Wasm instances, calling raw foreign addresses and Node single-executable assets belong to the target or its build tools. |
| node:test, node:test/reporters | Require the Node test runner, its execution context and event protocol. Assertions remain available separately. |
| node:sqlite | The database interface includes JS callbacks, extension loading and dynamically keyed rows. A portable typed database interface needs its own row and value contract. |

Underscore-prefixed internals are private to Node. This package has no
third-party package discovery, package installation or compatibility layer.
