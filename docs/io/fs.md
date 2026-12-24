# node:fs and node:fs/promises

## node:fs

Existing exports unchanged from `docs/scope.md`, exact names: `MakeDirectoryOptions`, `RmOptions`, `Stats`, `appendFileSync(path, data: string)`, `copyFileSync`, `existsSync`, `lstatSync`, `mkdirSync(path)`, `mkdirSync(path, options)`, `mkdtempSync`, `readFileSync(path)`, `readFileSync(path, encoding)`, `readdirSync(path)`, `realpathSync`, `renameSync`, `rmSync(path)`, `rmSync(path, options)`, `statSync`, `symlinkSync`, `unlinkSync`, `writeFileSync(path, data: string)`, `writeFileSync(path, data: Slice<uint8>)`. Their existing types, error contract and option classes do not change. New declarations in this module:

```ts
export class Dirent {
    constructor(name: string, parentPath: string, file: boolean, folder: boolean, link: boolean,
                fifo: boolean, socket: boolean, blockDevice: boolean, characterDevice: boolean);
    name(): string;
    parentPath(): string;
    isFile(): boolean;
    isDirectory(): boolean;
    isSymbolicLink(): boolean;
    isFIFO(): boolean;
    isSocket(): boolean;
    isBlockDevice(): boolean;
    isCharacterDevice(): boolean;
}

export class ReadDirectoryEntriesOptions {
    constructor();
    recursive: boolean | null;
}

export class OpenOptions {
    constructor(flags: string);
    flags: string;
    mode: uint32 | null;
}

export class StatOptions {
    constructor();
    bigint: boolean | null;
    throwIfNoEntry: boolean | null;
}

export class AccessMode {
    private constructor();
    static readonly F_OK: uint32;
    static readonly R_OK: uint32;
    static readonly W_OK: uint32;
    static readonly X_OK: uint32;
}

export class WatchEvent {
    constructor(eventType: string, filename: string | null);
    readonly eventType: string;
    readonly filename: string | null;
}

export class WatchOptions {
    constructor();
    persistent: boolean | null;
    recursive: boolean | null;
}

export class StreamOptions {
    constructor();
    flags: string | null;
    encoding: string | null;
    start: int64 | null;
    end: int64 | null;
    highWaterMark: uint32 | null;
    autoClose: boolean | null;
}

export class WriteStreamOptions {
    constructor();
    flags: string | null;
    encoding: string | null;
    mode: uint32 | null;
    highWaterMark: uint32 | null;
    autoClose: boolean | null;
    start: int64 | null;
}

export class FileHandle {
    private constructor();
    read(position: int64 | null, length: uint32, offset: uint32): Task<uint8[]>;
    write(data: owned<uint8[]>, position: int64 | null): Task<uint32>;
    writeText(data: string, position: int64 | null): Task<uint32>;
    stat(): Task<Stats>;
    truncate(length: int64): Task<void>;
    sync(): Task<void>;
    close(): Task<void>;
    isClosed(): boolean;
}

export class FSWatcher {
    private constructor();
    onEvent(listener: owned<(event: WatchEvent) => void>): EventSubscription;
    close(): void;
    isClosed(): boolean;
}

export function accessSync(path: string): void;
export function accessSync(path: string, mode: uint32): void;
export function appendFileSync(path: string, data: Slice<uint8>): void;
export function chmodSync(path: string, mode: uint32): void;
export function createReadStream(path: string): Readable;
export function createReadStream(path: string, options: StreamOptions): Readable;
export function createWriteStream(path: string): Writable;
export function createWriteStream(path: string, options: WriteStreamOptions): Writable;
export function lstatSync(path: string, options: StatOptions): Stats | null;
export function openSync(path: string): FileHandle;
export function openSync(path: string, options: OpenOptions): FileHandle;
export function readdirEntriesSync(path: string): Dirent[];
export function readdirEntriesSync(path: string, options: ReadDirectoryEntriesOptions): Dirent[];
export function readlinkSync(path: string): string;
export function truncateSync(path: string, length: int64): void;
export function utimesSync(path: string, atimeSeconds: float64, mtimeSeconds: float64): void;
export function watch(path: string, listener: owned<(event: WatchEvent) => void>): FSWatcher;
export function watch(path: string, options: WatchOptions, listener: owned<(event: WatchEvent) => void>): FSWatcher;
```

`Dirent` is a value copy made from the native entry in one call; `name()` is always a `string` (Node's `string | Buffer` and the `encoding: "buffer"` option are omitted). `readdirEntriesSync` is the separate function for Node's `readdir(path, { withFileTypes: true })` result form because a result that depends on an option is its own function in this form; `readdirSync` keeps returning `string[]` and gains no new overload. Both directory calls are in no fixed order. `lstatSync(path, options)` uses only `StatOptions.throwIfNoEntry`: `true` or `null` throws `ENOENT` for a missing path, `false` returns `null`; `bigint` is fixed false in the form and is omitted (Stats uses `int64`), a `StatOptions` with `bigint = true` is `ERR_INVALID_ARG_VALUE`. `openSync` returns a `FileHandle` instead of a raw numeric descriptor; `FileHandle` owns one native descriptor and all its byte operations are tasks. `read(position, length, offset)` reads up to `length` bytes from the current position when `position` is null or from the absolute byte position (at least 0), returning an owned `uint8[]` (empty only at EOF for an explicit position); `offset` is the position inside the result to start filling and must be at most `length`. `write` and `writeText` write the whole buffer or fail; they resolve the bytes written. `truncate` fails with `ERR_OUT_OF_RANGE` for a negative length. `close()` is idempotent, fails operations started after close with `EBADF` or `ERR_FILE_HANDLE_CLOSED`, and is the only owner of the descriptor. `stat()` returns a fresh `Stats`. A handle left open at the end of a task is still owned by the program and must be closed; the library does not close it on task close.

`createReadStream` and `createWriteStream` return the shared `node:stream` `Readable` and `Writable` classes, not a platform fs stream class, through the internal stream factory in `src/internal/stream.ts`; the native fs stream never appears in a public signature. `start`/`end` are inclusive byte offsets (`end` at most file size minus one, otherwise the stream ends at EOF); `flags` is `"r"` for reading and `"w"`, `"a"`, `"r+"`, `"wx"` or `"ax"` for writing; default is `"r"`/`"w"`. `encoding` is `"utf8"` only; other text is `ERR_INVALID_ARG_VALUE` (use `node:string_decoder` on bytes otherwise). Closing the returned stream closes the underlying native file; `close()` on the shared handle destroys it and fails pending tasks with `ERR_STREAM_DESTROYED`. `watch` starts one native watcher; the owned listener runs for every native event with a `WatchEvent` value copy whose `eventType` is `"rename"` or `"change"` and whose `filename` is the changed path relative to the watched path or `null`; the listener must not throw (a thrown error is a native uncaught error). `onEvent` returns an `EventSubscription` from `node:events` and removes the listener on `close()`. `FSWatcher.close()` is idempotent and stops watching; `recursive` is supported only where the platform supports it and otherwise fails at `watch` with the native code (`ERR_FEATURE_UNAVAILABLE_ON_PLATFORM`). `onEvent` takes an owned listener and is the typed subscription reused from `node:events`; there is no second subscription class. `accessSync(path)` checks existence (`F_OK`); `accessSync(path, mode)` uses the `AccessMode` bits and fails with `ENOENT` or `EACCES` as the platform says. `chmodSync` accepts mode bits 0..4095 (`ERR_OUT_OF_RANGE` outside). `utimesSync` takes seconds since the Unix epoch as `float64`; `NaN` or infinite values fail with `ERR_INVALID_ARG_VALUE`. `appendFileSync(path, Slice<uint8>)` copies the borrowed slice only for the call and appends bytes; the string form is unchanged.

**Errors.** Synchronous functions throw `Error` with the Node code at the start of the message (`ENOENT`, `EEXIST`, `EACCES`, `EPERM`, `ENOTDIR`, `EISDIR`, `ERR_INVALID_ARG_VALUE`, `ERR_OUT_OF_RANGE`, and platform codes such as `ENOTEMPTY`). Task-returning members and fs/promises functions always deliver errors in the task, including validation errors. `FileHandle.read` with a negative `position` or `length`/`offset` outside `uint32` / larger than remaining file is `ERR_OUT_OF_RANGE` or `ERR_INVALID_ARG_VALUE` in the task. `Dirent.name` is text and never bytes; a name that is not valid UTF-8 is replaced with U+FFFD by Node's string conversion, and a program that must preserve raw names uses `readdirSync` bytes only if the byte-name form is added later (omitted below). `existsSync` is unchanged and is false for broken links and missing paths.

**Native handle representation.** `FileHandle`, `FSWatcher`, and the native objects inside `Readable`/`Writable` are the only native owners. Each holds exactly one private platform object or descriptor; no descriptor number, watcher object, platform stream class or numeric handle token is exported, accepted in a public signature, or stored in a global table. The internal module `src/internal/stream.ts` (listed in `tsonic.json` `internal`) exposes `readableFromNative(native)` and `writableFromNative(native)` to sibling modules only; they are not exported from `node:stream`, and the native types never appear in public signatures. Byte ownership is explicit: sync byte inputs are `Slice<uint8>` borrowed for the call; `write` inputs are `owned<uint8[]>` retained until the write settles; every byte result is an owned `uint8[]`.

**JavaScript implementation.** `src/fs.mjs` is required only for operations whose Node declaration takes callbacks, `any` event arguments or platform option objects that the fixed form cannot pass: `openNative(path, flags, mode)` returning a native file handle, `readNative(handle, position, length, offset)` returning bytes, `writeNative(handle, bytes, position)` returning bytes written, `statNative(handleOrPath, follow)` returning stat data, `ftruncateNative`, `fsyncNative`, `closeNative`, `watchNative(path, recursive, callback)` returning a native watcher, `unwatchNative`, `readdirEntriesNative(path, recursive)` returning entry data, `accessNative(path, mode)`, `chmodNative`, `utimesNative`, `readStreamNative(path, options)`, `writeStreamNative(path, options)`. The public and internal wrappers declare `Task<...>` where an operation waits; the `.mjs` file does not construct a Tsonic Task or Promise, and completion crosses the common JavaScript backend Task/Promise boundary as in the shared design. It also checks fixed string flags/encodings before branching to literals. `src/fs.rules.json` states `thread: program`, `requires: nothing`, `fails: true` where Node can fail, `keeps: true` for task byte inputs, `calls: later` for watcher callbacks, `accepts: native` for watcher callbacks, `reenters: false` for file operations. Existing synchronous functions remain direct calls in `src/fs.ts`; no state is cached and nothing is opened at import time.

**Omissions.**
- Raw descriptor API: `openSync` numeric fd return, `readSync`, `writeSync`, `closeSync`, `fstatSync`, `ftruncateSync`, `fsyncSync`, `fdatasyncSync`, `fchmodSync`, `fchownSync`, `futimesSync`, and the numeric `fd` overloads of `readFile`/`writeFile`/`stat`: raw descriptors are not in the public form; use `FileHandle` and its tasks. Compiler request if synchronous positional reads are needed: a sync `FileHandle` with `readAt`/`writeAt` methods, not a raw integer.
- `readdir`/`readdirSync` options `encoding: "buffer"`, `withFileTypes` as a mutable option field, `base`/`recursive` string directory names: `Dirent` names are text, result-changing options are separate functions per design section 4, and recursive names with `Dirent` are covered by `readdirEntriesSync` but recursive string names are omitted (use repeated `readdirSync` calls).
- `bigint` Stats and `StatOptions.bigint`: `Stats` already fixes `int64` size and `float64` times; changing result type by option is omitted.
- `copyFile`/`cp` recursive directory copy, `cpSync`, `cp` and progress callbacks: not needed by measured programs and would add directory-walk policy (permissions, symlinks, force) with platform differences; `copyFileSync` remains file-only.
- `linkSync`, `link`, `lutimesSync`, `lchmodSync`, `lchownSync`, `fchownSync`, `chownSync`: hard links and ownership changes are not needed by measured programs and ownership often requires privileges; add with a separate program need.
- `fs.watch` options `encoding` (text only), `signal`, and watcher `error` event: text only and no abort signal; watcher errors are delivered by closing the watcher and are not a separate callback in this form.
- `exists` callback form, `unlink`/`rm`/`rmdir` callback forms, `fs.constants` object: replaced by sync functions, `Task` forms in `node:fs/promises`, and `AccessMode` constants.
- `Dir`, `opendirSync`, `opendir`, `Dirent` stream iteration, `glob`: directory iteration is covered by `readdirEntriesSync`; `Dir` is a second handle with platform iterator semantics and `glob` is not in the pinned declarations' essential surface; omitted until a program needs them.
- `fs.realpath` with cache/encoding option, `fs.symlink` type option on Windows, `fs.mkdir` with `mode`/recursive string return: existing `realpathSync`/`symlinkSync`/`mkdirSync` keep the scope form; adding return of the first created directory path would change the existing result type.

**Product files.**
```
src/fs.ts
src/fs/promises.ts
src/fs/stats.ts, src/fs/options.ts   (portable classes)
src/fs/from-node.ts                  (private host conversion)
src/fs.mjs
src/fs.rules.json
```

**Tests** (`contract/cases/fs/`):
- `dirent-kinds`: file, directory, link, FIFO and socket entries report exact predicates and string names.
- `readdir-entries-recursive`: order-independent sorted check of entries in a temporary tree.
- `open-read-position`: open, write, read at absolute positions, read at current position, EOF empty, close, use-after-close error.
- `open-file-handle-stat-truncate-sync`: stat, truncate, sync, close idempotence.
- `read-stream-bytes`: createReadStream chunks reassemble exact bytes, EOF null, close pending.
- `write-stream-text-bytes`: write, writeText, end, flush, queued order, close error.
- `fs-watch-event`: create/change/rename in a temporary folder, close stops events, subscription close removes listener.
- `access-modes`: F_OK/R_OK/W_OK/X_OK on existing, missing and non-readable cases as the platform allows.
- `chmod-utimes`: chmod bits and read back; utimes sets times, NaN/infinity errors, missing path ENOENT.
- `link-and-readlink`: symlinkSync then readlinkSync; broken link lstat distinguishes link.
- `append-bytes`: appendFileSync slice appends exact bytes.
- `stat-options-null`: lstatSync missing with `throwIfNoEntry=false` returns null; `true` throws ENOENT; `bigint=true` ERR_INVALID_ARG_VALUE.
- `error-codes`: ENOENT, EEXIST, ENOTDIR, EISDIR, ERR_OUT_OF_RANGE, ERR_INVALID_ARG_VALUE for each new function.
- `empty-and-largest`: empty file, write zero bytes, read length 0, largest allowed offset boundary.

## node:fs/promises

Existing exports unchanged from `docs/scope.md`, exact names: `copyFile`, `mkdir(path)`, `mkdir(path, options)`, `mkdtemp`, `readFile(path)`, `readFile(path, encoding)`, `readdir`, `rename`, `rm(path)`, `rm(path, options)`, `stat`, `unlink`, `writeFile(path, data: string)`, `writeFile(path, data: owned<uint8[]>)`. The option and `Stats` classes are those of `node:fs`. New declarations:

```ts
export function access(path: string): Task<void>;
export function access(path: string, mode: uint32): Task<void>;
export function appendFile(path: string, data: string): Task<void>;
export function appendFile(path: string, data: owned<uint8[]>): Task<void>;
export function chmod(path: string, mode: uint32): Task<void>;
export function lstat(path: string): Task<Stats>;
export function lstat(path: string, options: StatOptions): Task<Stats | null>;
export function open(path: string): Task<FileHandle>;
export function open(path: string, options: OpenOptions): Task<FileHandle>;
export function readdirEntries(path: string): Task<Dirent[]>;
export function readdirEntries(path: string, options: ReadDirectoryEntriesOptions): Task<Dirent[]>;
export function readlink(path: string): Task<string>;
export function truncate(path: string, length: int64): Task<void>;
export function utimes(path: string, atimeSeconds: float64, mtimeSeconds: float64): Task<void>;
export function watch(path: string): AsyncSequence<WatchEvent>;
export function watch(path: string, options: WatchOptions): AsyncSequence<WatchEvent>;
```

These are the task forms of the same `node:fs` operations, with the same behavior, ownership and error rules; `open` resolves a `FileHandle` that the task owns until the caller closes it, and every validation failure, including unknown flags and out-of-range mode, is inside the returned task. `readdirEntries` is the `Dirent[]` form of `readdir`, matching `readdirEntriesSync`. `watch` is the promise-module form: it returns an `AsyncSequence<WatchEvent>` produced by a Tsonic async generator in `src/fs/promises.ts` over a private `FSWatcher` (native bridge watcher); the generator yields each owned `WatchEvent` value copy, closing the sequence closes the watcher, and watcher failure ends the sequence with that error. No native file constructs an `AsyncSequence`. `watch` depends on async generators (part 15); if library-produced `AsyncSequence<T>` is unavailable, `watch` is omitted while `node:fs` `watch(path, listener)` remains. New option/type classes (`Dirent`, `ReadDirectoryEntriesOptions`, `OpenOptions`, `StatOptions`, `AccessMode`, `WatchEvent`, `WatchOptions`, `StreamOptions`, `WriteStreamOptions`, `FileHandle`, `FSWatcher`) are those of `node:fs` and imported from there; the stream classes are those of `node:stream`. No `Sync` suffix exists here; there are no sync functions in this module. The existing `writeFile` bytes overload remains `owned<uint8[]>` and retains the input until the task settles.

**Omissions** are the task-form counterparts of the `node:fs` omissions: `cp`, `glob`, `opendir`, `Dir`, callback forms, `exists`, raw fd forms, `constants`; plus `FileHandle.createReadStream`/`createWriteStream` methods (use `node:fs` `createReadStream`/`createWriteStream` with a path; a handle-based stream would add a second stream owner) and `FileHandle.readableWebStream`/`writer`/`readLines` (web/async-iterator forms). `FileHandle.chmod`, `chown`, `utimes`, `datasync`, `readv`, `writev`, `readFile`, `writeFile` methods and `filehandle` on streams are omitted; use path operations for chmod/utimes and `FileHandle.read`/`write` for I/O. Content streaming beyond `read` loop is provided by `node:fs` streams.

**Tests** (`contract/cases/fs-promises/`): reuse the `fs` cases in task form: `promises-open-read-write`, `promises-lstat-null`, `promises-readdir-entries`, `promises-access-chmod-utimes`, `promises-append-bytes`, `promises-watch-events` (async sequence and early close), `promises-error-in-task` (validation errors never thrown at call), `promises-task-keeps-bytes`. Every changed/new signature has a case and every named error code has a case, aligned with the product paths.
