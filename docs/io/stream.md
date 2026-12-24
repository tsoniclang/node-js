# node:stream, node:stream/promises, node:stream/consumers, node:stream/web

## node:stream

```ts
export class Readable {
    private constructor();
    read(): Task<uint8[] | null>;
    close(): void;
    isClosed(): boolean;
    pipe(destination: Writable): Writable;
    unpipe(destination: Writable): void;
    static fromBytes(data: owned<uint8[]>): Readable;
    static fromText(text: string): Readable;
}

export class Writable {
    private constructor();
    write(data: owned<uint8[]>): Task<void>;
    writeText(data: string): Task<void>;
    end(): Task<void>;
    close(): void;
    isClosed(): boolean;
}

export class Duplex {
    private constructor();
    read(): Task<uint8[] | null>;
    write(data: owned<uint8[]>): Task<void>;
    writeText(data: string): Task<void>;
    end(): Task<void>;
    close(): void;
    isClosed(): boolean;
}

export class Transform {
    private constructor();
    read(): Task<uint8[] | null>;
    write(data: owned<uint8[]>): Task<void>;
    writeText(data: string): Task<void>;
    end(): Task<void>;
    close(): void;
    isClosed(): boolean;
}

export class PassThrough {
    constructor();
    read(): Task<uint8[] | null>;
    write(data: owned<uint8[]>): Task<void>;
    writeText(data: string): Task<void>;
    end(): Task<void>;
    close(): void;
    isClosed(): boolean;
}

export function pipeline(source: Readable, destination: Writable): Task<void>;
export function pipeline(source: Readable, transform: Transform, destination: Writable): Task<void>;
export function pipeline(source: Readable, duplex: Duplex, destination: Writable): Task<void>;
export function pipeline(source: Readable, stages: owned<(Transform | Duplex | PassThrough)[]>, destination: Writable): Task<void>;
export function finished(stream: Readable): Task<void>;
export function finished(stream: Writable): Task<void>;
export function finished(stream: Duplex): Task<void>;
export function finished(stream: Transform): Task<void>;
export function finished(stream: PassThrough): Task<void>;
export function compose(first: Transform, ...others: Slice<Transform>): Transform;
export function getDefaultHighWaterMark(objectMode: boolean): uint32;
export function setDefaultHighWaterMark(objectMode: boolean, value: uint32): void;
export function isDisturbed(stream: Readable): boolean;
```

**Shared contract.** `node:stream` owns the stream wrappers; every other module returns or accepts these classes and calls their methods, never a platform stream, promise, callback-style event, structural match or implementation base. There is no inheritance between the classes; each repeats the shared method surface and delegates to one private native Node stream field. `Duplex`, `Transform`, `PassThrough`, zlib streams, tty-backed process streams and file streams expose the same read/write/end/close/isClosed operations. No `DuplexLike`, structural interface, or per-module stream type is added; a module that needs a stream returns or accepts one of these concrete classes.

**Constructors and cross-module integration.** `Readable`, `Writable`, `Duplex` and `Transform` have private constructors; their handles come from `Readable.fromBytes`/`fromText`, `PassThrough`, `node:fs` `createReadStream`/`createWriteStream`, `node:zlib` `create*`, and `node:process` / `node:child_process` standard streams. `PassThrough` is the one public stream constructor. An internal factory in `src/internal/stream.ts` returns a wrapper from a native stream for sibling library modules (`fs`, `zlib`, `child_process`, `process`, `tty`); this factory and the native stream type are never exported from `node:stream` or any public module. `node:child_process` standard-input and standard-output handles are constructed through that same factory as `Writable`/`Readable` (or `Duplex` for a bidirectional pipe); `tty` terminal operations take an existing `Readable`/`Writable` handle and never wrap it in a second public stream class. `pipeline` stages are matched by their exact concrete class; a `Transform` is accepted where a transform stage is required and a `Duplex` is accepted only in the middle duplex position. No implicit structural conversion between stream classes exists.

`read()` returns the next owned chunk of bytes; each call to `read()` is one pending read and may be overlapped only by taking another task after the previous one has settled. It returns `null` only after EOF and never before; after `close()` a pending read fails and a later read fails with `ERR_STREAM_DESTROYED` unless it already reached EOF, in which case it returns `null`. `Writable.write(data)` owns `data` for the whole task; it settles when the bytes have been accepted by the underlying sink (Node `write` callback), and a concurrent `write` call on the same writable queues in call order. `writeText(data)` encodes as UTF-8 and is equivalent to writing those bytes. `end()` ends the write side after queued writes settle, flushes, and resolves; calling `end()` twice resolves both only if the first succeeds, otherwise both fail with the first error. `close()` is synchronous, idempotent, ends both sides immediately, and fails pending reads/writes with `ERR_STREAM_DESTROYED`; it does not wait for peer close. `isClosed()` reports whether `close()` was called or the native stream was already destroyed.

`Readable.pipe` starts forwarding with host backpressure and returns the destination. It ends the destination on EOF. `unpipe` detaches just that destination. An error on the source does not guarantee closure of the destination. The caller owns cleanup. Test detachment, EOF and a failed source separately from pipeline failure.

The list form of `pipeline` accepts any number of intermediate stages, including zero. Order is the order in the list. Include a chain of five transforms and a mixed chain in the cases.

`pipeline` reads from `source`, writes each chunk to the next stage, and ends the destination; a middle `Duplex` stage is written on its writable side and read from its readable side at the same time, as Node's pipeline does. On success it resolves after the destination has ended and its write side is finished; it does not close caller-owned handles implicitly. On any read, write, transform or destination error it closes every handle it was given, releases the internal tasks, and fails with the first error. A closed or EOF source ends the destination with no error. `pipeline` does not accept the same handle in two positions; a duplicate is `ERR_INVALID_ARG_VALUE` in the returned task. `finished(stream)` resolves when the stream ends or closes without error and fails with the stream error if one occurs; it does not close the stream. For a `Writable` it waits for `finish` or `close`; for a `Readable` it waits for `end` or `close`; for both sides it waits for both, with an error taking precedence.

`compose` chains transforms and returns a `Transform` handle that writes into the first stage and reads from the last; closing the returned handle closes every stage it owns. It never returns a stage owned by the caller. `getDefaultHighWaterMark` and `setDefaultHighWaterMark` read and write Node's process-wide defaults; the input is a `uint32` and any narrower host limit gives `ERR_OUT_OF_RANGE`. `isDisturbed` reports whether a readable has been read from, piped, or closed.

**Native handle representation.** Each class owns exactly one private native Node stream object, created by the constructor or an internal factory from `fs`, `zlib`, `tty`, `readline`, `process` or `child_process`. No native stream, numeric id, registry token, opaque module id or platform class is exported or accepted in an exported signature. No public field holds native state. A wrapper never copies a stream handle into another class; a stream class owns its native object for its whole lifetime, and no public conversion between classes exists. Internal sibling modules reach the native object only through the private module `src/internal/stream.ts` (for example `nativeOf(stream)` for tty terminal operations or `readableFromNative(native)`/`writableFromNative(native)` for fs, zlib, process and child-process factories); that module is listed in `tsonic.json` `internal` and its types never appear in a public signature. Byte handoff follows the shared rule: synchronous inputs use `Slice<uint8>`; retained buffers and task inputs are `owned<uint8[]>`; every result is a fresh `uint8[]` owned by the caller.

**Errors.** All failures of `read`, `write`, `writeText`, `end`, `pipeline`, `finished` are delivered by the returned `Task`, never thrown at the call. Closing before a task settles fails it with `ERR_STREAM_DESTROYED`; a native stream error keeps Node's code at the start of the message. `pipeline` with a non-readable in the source position cannot be called because the types reject it; a writable passed where a transform is required is rejected by the type. `ERR_INVALID_ARG_VALUE` is used for a duplicate handle and for an empty transform list in `compose`.

**JavaScript implementation.** Node's stream callbacks (`data`, `readable`, `drain`, `finish`, `error`, `close`) need argument-erased listeners and an operation adapter for `write`/`end`; `@types/node` does not describe a typed callback form that Tsonic can use without `Unknown`. The internal bridge `src/stream.mjs` exposes only these native operations:

- `readChunk(stream)` — one read; completes with bytes or `null` only at EOF; fails after destroy or error
- `writeChunk(stream, bytes: Uint8Array)` — retains `bytes` until Node's write callback
- `endStream(stream)`
- `closeStream(stream): void`
- `isDestroyed(stream): boolean`
- `pipeStages(stages)` — internal call to Node `pipeline`; closes every stage on failure
- `finishedStream(stream)`
- `composeStages(stages): NativeStream` — returns a private native handle only inside this library
- `fromBytes(bytes: Uint8Array): NativeStream`, `fromText(text: string): NativeStream`, `passThrough(): NativeStream`
- `getHighWaterMark(objectMode: boolean): uint32`, `setHighWaterMark(objectMode: boolean, value: uint32): void`
- `isDisturbed(stream): boolean`

The public wrapper signatures are `Task<...>`; a native wait returns a Promise. Completion crossing the boundary uses the common JavaScript backend's Task/Promise conversion design, not a runtime helper in this library. These are the only stream operations genuinely not expressible in the existing descriptions; everything else is thin Tsonic delegation and type conversion. `src/stream.rules.json` records `thread: program`, `requires: nothing`, `fails` per operation, `keeps: true` for `writeChunk` (owned bytes retained until callback), `calls` (`later` for completion and `overlapping` only as Node allows separate operations), `accepts: native`, and `reenters: true`. No stream is opened at import time; all state is per handle.

**Product files.**
```
src/stream.ts
src/stream/promises.ts
src/stream/consumers.ts
src/stream.mjs
src/stream.rules.json
src/internal/stream.ts          (internal to this library, listed in tsonic.json)
```
`src/stream/web.ts` is not created because the whole module is omitted below.

**Omissions.**
- Event-style stream methods (`on("data")`, `on("readable")`, `on("drain")`, `on("error")`, `readable` events, `readableFlowing`, `isPaused`, `pause`, `resume`, `setEncoding`): replaced by the shared `read()/write()/end()/close()/isClosed()/finished()` contract; a program uses `node:events` only with its own emitters. `setEncoding` is omitted because text is obtained by decoding bytes with `node:string_decoder`, keeping byte ownership explicit.
- Callback constructors (`new Readable({ read })`, `new Writable({ write })`, `Transform` callbacks, `_read`/`_write` overrides): requires subclassing/callback protocols and hiding asynchronous callback ownership; use `Readable.fromBytes/fromText`, `PassThrough`, `fs` and `zlib` streams. Compiler request if program-defined transforms are needed: typed callback constructor fields with `calls`/`accepts` facts.
- `Readable.from`, `Writable.toWeb`, `Readable.fromWeb`, `Duplex.from`, `duplexPair`, `addAbortSignal`: iterables/web streams/abort signals are outside the form; `duplexPair` would return a native `Duplex` only with a socket pair owner outside this module.
- `Stream` base class, `stream.Duplex` prototype inheritance, `stream.isReadable`, `stream.isWritable`, `stream.isErrored`, `stream.isDestroyed`: classification by structural/prototype state; `isClosed` is on each handle.
- `setDefaultHighWaterMark` without an argument (Node reads/writes separate object-mode defaults): the boolean selects the same two values Node has.
- `stream.Readable` `map`, `filter`, `toArray`, `some`, `every`, `find`, `forEach`, `reduce`, `iterator`: array-style conveniences need async iteration over stream callback state; use a `while` loop with `read()` or `line` reading.

## node:stream/promises

```ts
export function pipeline(source: Readable, destination: Writable): Task<void>;
export function pipeline(source: Readable, transform: Transform, destination: Writable): Task<void>;
export function pipeline(source: Readable, duplex: Duplex, destination: Writable): Task<void>;
export function pipeline(source: Readable, stages: owned<(Transform | Duplex | PassThrough)[]>, destination: Writable): Task<void>;
export function finished(stream: Readable): Task<void>;
export function finished(stream: Writable): Task<void>;
export function finished(stream: Duplex): Task<void>;
export function finished(stream: Transform): Task<void>;
export function finished(stream: PassThrough): Task<void>;
```

These are the same functions and contracts as in `node:stream`, re-exported under the subpath where Node programs look for the task form. `node:stream`'s callback `pipeline`/`finished` overloads are the same operations in task form; no callback-style duplicate is offered. Test names under `contract/cases/stream/` cover both module paths with identical cases (`pipeline-basic`, `pipeline-error-closes`, `finished-end`, `finished-error`).

## node:stream/consumers

```ts
export function bytes(source: Readable): Task<uint8[]>;
export function text(source: Readable, encoding: string): Task<string>;
export function text(source: Readable): Task<string>;
```

`bytes` reads to EOF and returns one owned `uint8[]`; on read error it closes `source` and fails with that error. `text` decodes with `"utf8"` only, or the given encoding after the same fixed-list check as `node:fs`; invalid encoding fails the task with `ERR_INVALID_ARG_VALUE` without changing the stream. `encoding` values other than `"utf8"` are omitted; use `node:string_decoder` for other encodings. Node's `arrayBuffer` is omitted because Tsonic has no `ArrayBuffer` type; `bytes` is its form. `blob` is omitted because no `Blob` type exists in the form. `json` is omitted because neither the language nor these libraries have JSON (part 16, section 2).

Tests: `consumers-bytes`, `consumers-text`, `consumers-text-bad-encoding`, `consumers-read-error`.

## node:stream/web

**Whole module omitted.** Its exports (`ReadableStream`, `WritableStream`, `TransformStream`, controllers, queuing strategies, `TextEncoderStream`, `TextDecoderStream`, `ByteLengthQueuingStrategy`, `CountQueuingStrategy`, compression streams and `isReadableStream`/`isWritableStream` predicates) are the WHATWG web stream model, a second stream system competing with the shared Node stream contract. They require controller and strategy handles with callbacks and many nested platform classes, and no measured program in `.analysis/what-programs-need.md` needs them. The platform web types are not in Tsonic's form (no `any`, no platform class, no opaque handles). If a program needs web streams, the compiler request is a first-class typed producer/consumer adapter over `Readable`/`Writable` rather than exposing WHATWG controller classes.

## Lane product file tree

```
src/
  events.ts                  src/events.mjs                  src/events.rules.json
  stream.ts                  src/stream.mjs                  src/stream.rules.json
  stream/promises.ts         src/stream/consumers.ts
  fs.ts                      src/fs.mjs                      src/fs.rules.json
  fs/promises.ts             src/fs/stats.ts                 src/internal/stream.ts
  zlib.ts                    src/zlib.mjs                    src/zlib.rules.json
  readline.ts                src/readline/promises.ts        src/readline.mjs                src/readline.rules.json
  buffer.ts
  string_decoder.ts
  timers.ts                  src/timers/promises.ts          src/timers.mjs                  src/timers.rules.json
  tty.ts                     src/tty.mjs                      src/tty.rules.json
```

`src/fs/stats.ts` and `src/internal/stream.ts` are internal conversions/factories listed in `tsonic.json` `internal`. No other file is proposed for this lane. `buffer`, `string_decoder` and the two `readline` modules use no native bridge file; `stream/promises`, `stream/consumers`, `fs/promises` and `timers/promises` are typed wrappers over their module's implementation and shared bridge where named.
