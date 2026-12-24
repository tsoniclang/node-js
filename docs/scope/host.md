# Host modules

## node:util

    export class FormatOptions { constructor(); colors: boolean | null; depth: int32 | null; showHidden: boolean | null; compact: boolean | null; breakLength: int32 | null; maxArrayLength: int32 | null; maxStringLength: int32 | null; sorted: boolean | null; getters: boolean | null; numericSeparator: boolean | null }
    export class ParseArgsOption implements ImplicitlyCopyable { constructor(type: string); type: string; short: string | null; multiple: boolean | null; default: string | null }
    export class ParseArgsOptionsConfig { constructor(options: Map<string, ParseArgsOption>); readonly options: Map<string, ParseArgsOption>; allowPositionals: boolean | null; strict: boolean | null }
    export class ParseArgsResult { constructor(values: owned<Map<string, string[]>>, positionals: owned<string[]>); readonly values: Map<string, string[]>; readonly positionals: string[]; get(name: string): string | null; getAll(name: string): string[] }
    export class TextEncodeIntoResult { constructor(read: uint32, written: uint32); readonly read: uint32; readonly written: uint32 }
    export class TextEncoder { constructor(); readonly encoding: string; encode(text: string): uint8[]; encodeInto(text: string, destination: mut<Slice<uint8>>): TextEncodeIntoResult }
    export class TextDecoder { constructor(label: string | null, fatal: boolean | null, ignoreBOM: boolean | null); readonly encoding: string; readonly fatal: boolean; readonly ignoreBOM: boolean; decode(this: mut<TextDecoder>): string; decode(this: mut<TextDecoder>, data: Slice<uint8>): string; decode(this: mut<TextDecoder>, data: Slice<uint8>, stream: boolean): string }
    export function format(template: string, ...parts: Slice<string>): string;
    export function formatWithOptions(options: FormatOptions, template: string, ...parts: Slice<string>): string;
    export function inspect(value: string): string;
    export function inspect(value: string, options: FormatOptions): string;
    export function inspect(value: Slice<uint8>): string;
    export function inspect(value: Slice<uint8>, options: FormatOptions): string;
    export function inspect(value: Slice<float64>): string;
    export function inspect(value: Slice<float64>, options: FormatOptions): string;
    export function isDeepStrictEqual(actual: string, expected: string): boolean;
    export function isDeepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>): boolean;
    export function stripVTControlCharacters(text: string): string;
    export function toUSVString(text: string): string;
    export function styleText(format: string, text: string): string;
    export function styleText(formats: Slice<string>, text: string): string;
    export function parseEnv(content: string): Map<string, string>;
    export function parseArgs(config: ParseArgsOptionsConfig, args: Slice<string>): ParseArgsResult;

## node:worker_threads

    export class ResourceLimits { constructor(); maxOldGenerationSizeMb: uint32 | null; maxYoungGenerationSizeMb: uint32 | null; codeRangeSizeMb: uint32 | null; stackSizeMb: uint32 | null }
    export class WorkerOptions { constructor(); execArgv: string[] | null; env: Map<string, string> | null; argv: string[] | null; resourceLimits: ResourceLimits | null; stdin: boolean | null; stdout: boolean | null; stderr: boolean | null; workerData: string | uint8[] | null; name: string | null }
    export class Worker { constructor(filename: string); constructor(filename: string, options: WorkerOptions); postMessage(data: string | uint8[]): void; postMessage(data: string | uint8[], port: MessagePort): void; terminate(): Task<int32>; ref(): void; unref(): void; threadId(): int32; resourceLimits(): ResourceLimits; threadName(): string | null; readonly stdin: Writable | null; readonly stdout: Readable; readonly stderr: Readable; onMessage(listener: owned<(message: owned<string | uint8[]>, ports: owned<MessagePort[]>) => void>): origins<EventSubscription, listener>; onMessageError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener>; onError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener>; onExit(listener: owned<(code: int32) => void>): origins<EventSubscription, listener>; onOnline(listener: owned<() => void>): origins<EventSubscription, listener> }
    export class MessagePort { constructor(handle: owned<MessagePortHandle>); postMessage(worker: WorkerHandle, data: string | uint8[]): void; postMessage(data: string | uint8[]): void; postMessage(data: string | uint8[], port: MessagePort): void; close(): void; isClosed(): boolean; start(): void; onMessage(listener: owned<(message: owned<string | uint8[]>, ports: owned<MessagePort[]>) => void>): origins<EventSubscription, listener>; onMessageError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener>; onClose(listener: owned<() => void>): origins<EventSubscription, listener> }
    export class MessageChannel { constructor(); readonly port1: MessagePort; readonly port2: MessagePort }
    export class BroadcastChannel { constructor(name: string); name(): string; postMessage(data: string | uint8[]): void; close(): void; isClosed(): boolean; onMessage(listener: owned<(message: owned<string | uint8[]>) => void>): origins<EventSubscription, listener>; onMessageError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener> }
    export function isMainThread(): boolean;
    export function threadId(): int32;
    export function parentPort(): MessagePort | null;
    export function workerData(): string | uint8[] | null;
