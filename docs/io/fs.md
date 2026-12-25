# node:fs and node:fs/promises

## node:fs

Except for mkdir with options, existing exports unchanged from `docs/scope.md`, exact names: `MakeDirectoryOptions`, `RmOptions`, `Stats`, `appendFileSync(path, data: string)`, `copyFileSync`, `existsSync`, `lstatSync`, `mkdirSync(path)`, `mkdirSync(path, options)`, `mkdtempSync`, `readFileSync(path)`, `readFileSync(path, encoding)`, `readdirSync(path)`, `realpathSync`, `renameSync`, `rmSync(path)`, `rmSync(path, options)`, `statSync`, `symlinkSync`, `unlinkSync`, `writeFileSync(path, data: string)`, `writeFileSync(path, data: Slice<uint8>)`. Their existing types, error contract and option classes do not change. New declarations in this module:

```ts
export class Dirent {
    constructor(name: string, parentPath: string, file: boolean, folder: boolean, link: boolean,
                fifo: boolean, socket: boolean, blockDevice: boolean, characterDevice: boolean);
    readonly name: string;
    readonly parentPath: string;
    isFile(): boolean;
    isDirectory(): boolean;
    isSymbolicLink(): boolean;
    isFIFO(): boolean;
    isSocket(): boolean;
    isBlockDevice(): boolean;
    isCharacterDevice(): boolean;
}

export class ReadDirectoryOptions {
    constructor();
    recursive: boolean | null;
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

export class CopyOptions {
    constructor();
    recursive: boolean | null;
    dereference: boolean | null;
    force: boolean | null;
    errorOnExist: boolean | null;
    preserveTimestamps: boolean | null;
    verbatimSymlinks: boolean | null;
}
export class GlobOptions {
    constructor();
    cwd: string | null;
    exclude: string[] | null;
}
export class StatFs {
    constructor(type: int64, bsize: int64, blocks: int64, bfree: int64, bavail: int64, files: int64, ffree: int64);
    readonly type: int64;
    readonly bsize: int64;
    readonly blocks: int64;
    readonly bfree: int64;
    readonly bavail: int64;
    readonly files: int64;
    readonly ffree: int64;
}
export class StatOptions {
    constructor();
    throwIfNoEntry: boolean | null;
}

export class constants {
    private constructor();
    static readonly F_OK: uint32 = 0;
    static readonly R_OK: uint32 = 4;
    static readonly W_OK: uint32 = 2;
    static readonly X_OK: uint32 = 1;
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
    constructor(handle: owned<FileHandleHandle>);
    readSync(buffer: mut<Slice<uint8>>, position: int64 | null): uint32;
    writeSync(data: Slice<uint8>, position: int64 | null): uint32;
    writeSync(data: string, position: int64 | null): uint32;
    closeSync(): void;
    release(this: mut<FileHandle>): void;
    read(position: int64 | null, length: uint32): Task<uint8[]>;
    write(data: owned<uint8[]>, position: int64 | null): Task<uint32>;
    write(data: string, position: int64 | null): Task<uint32>;
    stat(): Task<Stats>;
    truncate(length: int64): Task<void>;
    sync(): Task<void>;
    close(): Task<void>;
    isClosed(): boolean;
}

export class FSWatcher {
    constructor(handle: owned<FSWatcherHandle>, listener: owned<(event: WatchEvent) => void>);
    onError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener>;
    onChange(listener: owned<(event: WatchEvent) => void>): origins<EventSubscription, listener>;
    close(): void;
    isClosed(): boolean;
}

export function readdirSync(path: string, options: ReadDirectoryOptions): string[];
export function mkdirSync(path: string, options: MakeDirectoryOptions): string | null;
export function symlinkSync(target: string, path: string, type: string): void;
export function readSync(file: FileHandle, buffer: mut<Slice<uint8>>, position: int64 | null): uint32;
export function writeSync(file: FileHandle, data: Slice<uint8>, position: int64 | null): uint32;
export function writeSync(file: FileHandle, data: string, position: int64 | null): uint32;
export function closeSync(file: FileHandle): void;
export function statSync(path: string, options: StatOptions): Stats | null;
export function cpSync(from: string, to: string): void;
export function cpSync(from: string, to: string, options: CopyOptions): void;
export function rmdirSync(path: string): void;
export function linkSync(existing: string, path: string): void;
export function chownSync(path: string, uid: int32, gid: int32): void;
export function lchownSync(path: string, uid: int32, gid: int32): void;
export function lutimesSync(path: string, atimeSeconds: float64, mtimeSeconds: float64): void;
export function statfsSync(path: string): StatFs;
export function opendirSync(path: string): Sequence<Dirent>;
export function globSync(pattern: string): string[];
export function globSync(pattern: string, options: GlobOptions): string[];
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
export function watch(path: string, listener: owned<(event: WatchEvent) => void>): origins<FSWatcher, listener>;
export function watch(path: string, options: WatchOptions, listener: owned<(event: WatchEvent) => void>): origins<FSWatcher, listener>;
```

Dirent snapshots the entry. Directory order is unspecified. Use readdirEntries
for typed entries. The existing readdir returns names. A missing path returns
null only for stat and lstat with throwIfNoEntry set false. File sizes are
int64. A handle owns the descriptor. A null position uses the current cursor.
An explicit nonnegative position leaves the cursor unchanged. A read returns
up to the requested count and a write reports the actual count. EOF is zero
bytes. A synchronous read fills only the given view. A pending asynchronous
read owns its result storage. Never retain a mutable loan across a wait.

Copy honors the recursion, overwrite, symlink and timestamp options on the
host. Conflicting link policies fail with ERR_INVALID_ARG_VALUE. Removing
a nonempty directory fails. Permission errors from link, chown and time
changes are reported unchanged. StatFs copies exact integer counts. Glob
uses the selected working directory and exclusion patterns. The directory
and glob iterators close on failure, exhaustion or early exit. Cover all
these cases, an empty directory, short I/O and a nonzero slice offset.


`createReadStream` and `createWriteStream` return the shared `node:stream` `Readable` and `Writable` classes, not a platform fs stream class, through the internal stream factory in `src/internal/stream.ts`; the native fs stream never appears in a public signature. `start`/`end` are inclusive byte offsets (`end` at most file size minus one, otherwise the stream ends at EOF); `flags` is `"r"` for reading and `"w"`, `"a"`, `"r+"`, `"wx"` or `"ax"` for writing; default is `"r"`/`"w"`. `encoding` is `"utf8"` only; other text is `ERR_INVALID_ARG_VALUE` (use `node:string_decoder` on bytes otherwise). Closing the returned stream closes the underlying native file; `close()` on the shared handle destroys it and fails pending tasks with `ERR_STREAM_DESTROYED`. `watch` starts one native watcher; the owned listener runs for every native event with a `WatchEvent` value copy whose `eventType` is `"rename"` or `"change"` and whose `filename` is the changed path relative to the watched path or `null`; listener errors propagate according to the subscription contract. `onChange` returns an `EventSubscription` from `node:events` and removes the listener on `close()`. `FSWatcher.close()` is idempotent and stops watching; `recursive` is supported only where the platform supports it and otherwise fails at `watch` with the native code (`ERR_FEATURE_UNAVAILABLE_ON_PLATFORM`). `onChange` takes an owned listener and is the typed subscription reused from `node:events`; there is no second subscription class. `accessSync(path)` checks existence (`F_OK`); `accessSync(path, mode)` uses the `constants` bits and fails with `ENOENT` or `EACCES` as the platform says. `chmodSync` accepts mode bits 0..4095 (`ERR_OUT_OF_RANGE` outside). `utimesSync` takes seconds since the Unix epoch as `float64`; `NaN` or infinite values fail with `ERR_INVALID_ARG_VALUE`. `appendFileSync(path, Slice<uint8>)` copies the borrowed slice only for the call and appends bytes; the string form is unchanged.

**Errors.** Synchronous functions throw `Error` with the Node code at the start of the message (`ENOENT`, `EEXIST`, `EACCES`, `EPERM`, `ENOTDIR`, `EISDIR`, `ERR_INVALID_ARG_VALUE`, `ERR_OUT_OF_RANGE`, and platform codes such as `ENOTEMPTY`). Task-returning members and fs/promises functions always deliver errors in the task, including validation errors. `FileHandle.read` with a negative `position` or an unrepresentable position is `ERR_OUT_OF_RANGE` or `ERR_INVALID_ARG_VALUE` in the task. `Dirent.name` is text and never bytes; a name that is not valid UTF-8 is replaced with U+FFFD by Node's string conversion, and a program that must preserve raw names uses `readdirSync` bytes only if the byte-name form is added later (omitted below). `existsSync` is unchanged and is false for broken links and missing paths.

**Native handle representation.** `FileHandle`, `FSWatcher`, and the native objects inside `Readable`/`Writable` are the only native owners. Each holds exactly one private platform object or descriptor; no descriptor number, watcher object, platform stream class or numeric handle token is exported, accepted in a public signature, or stored in a global table. The internal module `src/internal/stream.ts` (listed in `tsonic.json` `internal`) exposes `readableFromNative(native)` and `writableFromNative(native)` to sibling modules only; they are not exported from `node:stream`, and the native types never appear in public signatures. Byte ownership is explicit: sync byte inputs are `Slice<uint8>` borrowed for the call; `write` inputs are `owned<uint8[]>` retained until the write settles; every byte result is an owned `uint8[]`.

**JavaScript implementation.** Directly described functions handle simple file operations. The internal file handle owns its descriptor, pending operations and final close. A pending open has one cancellation guard until the descriptor reaches its owner. The public synchronous functions delegate to the corresponding methods on FileHandle. The private from-node module owns the shared stat, file system and directory-entry conversions, and options owns position, length and time validation. File streams use the shared Readable and Writable factories. They carry bytes even when utf8 is selected. A caller who disables automatic close owns the explicit close of the stream. No descriptor leaves the private module.

Watchers use the platform event registration and one removal closure per additional subscription. The initial listener belongs to the lifetime of the watcher. The asynchronous form consumes the platform watch iterator. Closing a pending iteration aborts the watch, and the Tsonic generator converts each result into an owned WatchEvent. No event table or second queue is required.

### Directory options and watcher failures

Synchronous directory enumeration opens the directory on first use and closes it in a finally block. Async directory enumeration and glob use the platform async iterators with the common target conversion. Returning early closes the iterator. Both glob forms use optional cwd and exclusion fields.

Recursive readdir returns relative names. The mkdir overload with options
replaces the existing void result and returns the first created path, or
null when no recursive directory was created. Its task counterpart does the
same. Code ignoring a result keeps its call syntax. Symlink type is file,
dir or junction, validated at the boundary. The host determines support.
Test recursive names, the first created directory, no change on repeat,
a nonexistent parent in ordinary mode and each link type.

A watch error reaches onError before the watcher closes. With no listener,
propagate the error through the host error channel. A listener failure has
the same rule as every other callback. Closing removes subscriptions.

**Omissions.**
- `exists` callback form, `unlink`/`rm`/`rmdir` callback forms, `fs.constants` object: replaced by sync functions, `Task` forms in `node:fs/promises`, and `constants` constants.

**Product files.**
```
src/fs.ts
src/fs/promises.ts
src/fs/stats.ts, src/fs/options.ts   (portable classes)
src/fs/from-node.ts, src/fs/from-node.mjs  (private host conversion)
src/fs.mjs, src/fs.rules.json
src/fs/promises.mjs, src/fs/promises.rules.json
src/fs/watch.ts, src/fs/watch.mjs, src/fs/watch.rules.json
src/fs/streams.ts, src/fs/streams.mjs, src/fs/streams.rules.json
src/internal/fs-handles.ts, src/internal/fs-handles.mjs, src/internal/fs-handles.rules.json
src/internal/fs-watch-handles.ts, src/internal/fs-watch-handles.rules.json
```

**Tests** (`contract/cases/fs/`):
- `dirent-kinds`: file, directory, link, FIFO and socket entries report exact predicates and string names.
- `readdir-entries-recursive`: order-independent sorted check of entries in a temporary tree.
- `open-read-position`: open, write, read at absolute positions, read at current position, EOF empty, close, use-after-close error.
- `open-file-handle-stat-truncate-sync`: stat, truncate, sync, close idempotence.
- `read-stream-bytes`: createReadStream chunks reassemble exact bytes, EOF null, close pending.
- `write-stream-text-bytes`: write, write, end, flush, queued order, close error.
- `fs-watch-event`: create/change/rename in a temporary folder, close stops events, subscription close removes listener.
- `access-modes`: F_OK/R_OK/W_OK/X_OK on existing, missing and non-readable cases as the platform allows.
- `chmod-utimes`: chmod bits and read back; utimes sets times, NaN/infinity errors, missing path ENOENT.
- `link-and-readlink`: symlinkSync then readlinkSync; broken link lstat distinguishes link.
- `append-bytes`: appendFileSync slice appends exact bytes.
- `stat-options-null`: lstatSync missing with `throwIfNoEntry=false` returns null; `true` throws ENOENT.
- `error-codes`: ENOENT, EEXIST, ENOTDIR, EISDIR, ERR_OUT_OF_RANGE, ERR_INVALID_ARG_VALUE for each new function.
- `empty-and-largest`: empty file, write zero bytes, read length 0, absolute position and partial read.

## node:fs/promises

Except for mkdir with options, existing exports unchanged from `docs/scope.md`, exact names: `copyFile`, `mkdir(path)`, `mkdir(path, options)`, `mkdtemp`, `readFile(path)`, `readFile(path, encoding)`, `readdir`, `rename`, `rm(path)`, `rm(path, options)`, `stat`, `unlink`, `writeFile(path, data: string)`, `writeFile(path, data: owned<uint8[]>)`. The option and `Stats` classes are those of `node:fs`. New declarations:

```ts
export function cp(from: string, to: string): Task<void>;
export function cp(from: string, to: string, options: CopyOptions): Task<void>;
export function rmdir(path: string): Task<void>;
export function link(existing: string, path: string): Task<void>;
export function chown(path: string, uid: int32, gid: int32): Task<void>;
export function lchown(path: string, uid: int32, gid: int32): Task<void>;
export function lutimes(path: string, atimeSeconds: float64, mtimeSeconds: float64): Task<void>;
export function statfs(path: string): Task<StatFs>;
export function opendir(path: string): AsyncSequence<Dirent>;
export function glob(pattern: string): AsyncSequence<string>;
export function glob(pattern: string, options: owned<GlobOptions>): AsyncSequence<string>;
export function readdir(path: string, options: ReadDirectoryOptions): Task<string[]>;
export function mkdir(path: string, options: MakeDirectoryOptions): Task<string | null>;
export function symlink(target: string, path: string): Task<void>;
export function symlink(target: string, path: string, type: string): Task<void>;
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

These are the task forms of the same `node:fs` operations, with the same behavior, ownership and error rules; `open` resolves a `FileHandle` that the task owns until the caller closes it, and every validation failure, including unknown flags and out-of-range mode, is inside the returned task. `readdirEntries` is the `Dirent[]` form of `readdir`, matching `readdirEntriesSync`. `watch` is the promise-module form: it returns an `AsyncSequence<WatchEvent>` produced by a Tsonic async generator in `src/fs/watch.ts` over the native watch iterator; the generator yields each owned `WatchEvent` value copy, closing the sequence closes the watcher, and watcher failure ends the sequence with that error. The backend converts the platform async iterator to a sequence. New option/type classes (`Dirent`, `ReadDirectoryEntriesOptions`, `OpenOptions`, `StatOptions`, `constants`, `WatchEvent`, `WatchOptions`, `StreamOptions`, `WriteStreamOptions`, `FileHandle`, `FSWatcher`) are those of `node:fs` and imported from there; the stream classes are those of `node:stream`. No `Sync` suffix exists here; there are no sync functions in this module. The existing `writeFile` bytes overload remains `owned<uint8[]>` and retains the input until the task settles.

**Omissions.** Numeric descriptors expose process-private host identities. The public handle keeps them private. A callback version of each task would duplicate its completion channel.

**Tests** (`contract/cases/fs-promises/`): reuse the `fs` cases in task form: `promises-open-read-write`, `promises-lstat-null`, `promises-readdir-entries`, `promises-access-chmod-utimes`, `promises-append-bytes`, `promises-watch-events` (async sequence and early close), `promises-error-in-task` (validation errors never thrown at call), `promises-task-keeps-bytes`. Every changed/new signature has a case and every named error code has a case, aligned with the product paths.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/fs-handles.ts` or `src/internal/fs-watch-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
