# node:tty

## node:tty

```ts
export class WindowSize {
    constructor(columns: uint32, rows: uint32);
    readonly columns: uint32;
    readonly rows: uint32;
}

export function isatty(fd: int32): boolean;
export function isRaw(stream: Readable): boolean;
export function setRawMode(stream: Readable, enabled: boolean): void;
export function getWindowSize(stream: Readable): WindowSize;
export function getWindowSize(stream: Writable): WindowSize;
export function setWindowSize(stream: Readable, columns: uint32, rows: uint32): void;
export function setWindowSize(stream: Writable, columns: uint32, rows: uint32): void;
export function columns(stream: Writable): uint32;
export function rows(stream: Writable): uint32;
export function hasColors(stream: Writable, count: uint32): boolean;
export function hasColors(stream: Writable): boolean;
export function clearLine(stream: Writable, direction: int32): boolean;
export function cursorTo(stream: Writable, x: int32, y: int32): boolean;
export function cursorTo(stream: Writable, x: int32): boolean;
export function moveCursor(stream: Writable, dx: int32, dy: int32): boolean;
export function clearScreenDown(stream: Writable): boolean;
```

`Readable` and `Writable` are the shared classes of `node:stream`; no `tty.ReadStream` or `tty.WriteStream` class, `DuplexLike`, or platform socket is in this module. A TTY stream is obtained from `node:process` (stdin/stdout/stderr) or another module through the shared stream handles; terminal operations take that handle and fail with the native code when its native object is not a TTY. This keeps one stream representation and lets a TTY handle be passed directly to `readline` as `Readable`/`Writable` without conversion.

**Behavior and ownership.** `isatty(fd)` reports whether the file descriptor is a terminal; a negative descriptor or one above 2147483647 fails with `ERR_OUT_OF_RANGE` before the native call. `setRawMode(stream, enabled)` toggles raw mode and throws `ERR_INVALID_STATE` if the stream is closed or the stream is not a TTY; `isRaw` reports the current mode. `getWindowSize` returns a `WindowSize` value copy with current columns and rows; `setWindowSize` validates that both are at least 1 and at most 65535 (`ERR_OUT_OF_RANGE`) and updates the terminal when it supports it. On a non-TTY native stream the terminal-only operations fail with the native code (`ERR_TTY_INIT_FAILED` or `ENOTTY`, as Node says). `columns`/`rows` read the cached window dimensions after the first query. `hasColors(count)` follows Node's terminal capability check with the given color count; without `count` it reports whether the stream supports any color. `cursorTo` with only `x` uses the current row; `cursorTo(x, y)` sets both. Cursor and line operations write ANSI sequences and return `true` when written, `false` when the stream is not a TTY. `WindowSize` is a copyable value class, not a handle.

**Errors and handles.** Task errors of the underlying stream are delivered by its `Task` methods; `isatty`, option validation and terminal failures throw synchronously as `Error` with Node's code. The stream handle owns its native stream; tty functions do not close it. Bytes follow the shared ownership rule (`owned<uint8[]>` retained by stream tasks; no borrowed buffer retained). No raw file descriptor is exposed.

**JavaScript implementation and handles.** `src/tty.mjs` is required for typed terminal operations because the platform `tty.ReadStream`/`WriteStream` extend `net.Socket` and the descriptions expose platform classes and callbacks. It operates on the native object obtained from `src/internal/stream.ts` `nativeOf(stream)`; that accessor is internal to this library and never appears in a public signature. Its operations are `isTty(fd): boolean`, `isRaw(native): boolean`, `setRawMode(native, enabled): void`, `windowSize(native): WindowSizeData`, `setWindowSize(native, columns, rows): void`, `hasColors(native, count): boolean`, `clearLine(native, direction): boolean`, `cursorTo(native, x, y): boolean`, `moveCursor(native, dx, dy): boolean`, `clearScreenDown(native): boolean`. `src/tty.rules.json` states `thread: program`, `requires: nothing`, `fails: true` where the native call can fail, `keeps: true` for owned bytes retained through completion, `calls: during`/`later` for stream write completion, `accepts: native`, `reenters: false`. Native streams are reached only through the private stream wrapper; no file descriptor, numeric id or native stream is returned or accepted publicly. Nothing runs at import time. The tty module itself creates no Task or Promise; waiting operations use the shared stream wrappers whose Task/Promise boundary is defined by the common JavaScript backend design.

**Product files.**
```
src/tty.ts
src/tty.mjs
src/tty.rules.json
```

**Omissions.** `tty.ReadStream`/`WriteStream` classes and their platform `net.Socket` inheritance (and socket members such as `connect`, `address`, `remoteAddress`), direct construction from a raw file descriptor, `process.stdin`/`stdout` construction here (the `node:process` lane supplies the shared stream handles), `emitKeypressEvents`, keypress events, mutable `columns`/`rows` fields (functions are used), `clearLine`/`cursorTo`/`moveCursor` flexible overloads with callback arguments, `hasColors` with environment override, `ReadStream` pause/resume/pipe, and `WriteStream.write` callback overloads: platform base classes, inherited socket surface, mutable exported fields and callback forms are not in the form; use the shared stream methods and `node:events` for program events. `isatty` on Windows returns the platform's native result; tests avoid system-specific TTY output. If the process lane later decides to expose a distinct absolute-size/cursor handle instead of shared streams, this module must be coordinated with that lane rather than adding a parallel stream class.

**Tests** (`contract/cases/tty/`): `isatty-invalid-fd`, `window-size-value`, `window-size-range`, `non-tty-operations-error` (skips printing where no TTY exists), `raw-mode-error-on-non-tty`, `stream-handle-close-error`. Real TTY behavior is tested manually or under a pseudo-terminal job and is not part of the portable expected-output cases.
