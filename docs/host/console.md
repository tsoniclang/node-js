## node:console

Product tree:

    src/console.ts            public node:console
    src/console/format.ts     internal: text-only line formatting over node:util
    docs/host/console.md

`src/console/format.ts` is listed in `tsonic.json` `internal`; it calls the described `util` formatting functions and holds no state. No native file; writes go through the shared `node:stream` `Writable` writers, and the default writers come from `node:process`'s `WriteStream.writable()`.

```ts
export class ConsoleOptions {
    constructor();
    stdout: Writable | null;
    stderr: Writable | null;
    ignoreErrors: boolean | null;
    colorMode: string | null;
}

export class Console {
    constructor(options: ConsoleOptions | null);
    log(message: string, ...parts: Slice<string>): Task<void>;
    info(message: string, ...parts: Slice<string>): Task<void>;
    warn(message: string, ...parts: Slice<string>): Task<void>;
    error(message: string, ...parts: Slice<string>): Task<void>;
    debug(message: string, ...parts: Slice<string>): Task<void>;
    trace(message: string, ...parts: Slice<string>): Task<void>;
    dir(message: string): Task<void>;
    assert(condition: boolean, message: string, ...parts: Slice<string>): Task<void>;
    count(label: string): Task<void>;
    countReset(label: string): void;
    group(label: string, ...parts: Slice<string>): Task<void>;
    groupEnd(): Task<void>;
    time(label: string): void;
    timeLog(label: string, ...parts: Slice<string>): Task<void>;
    timeEnd(label: string): Task<void>;
    clear(): Task<void>;
    write(text: string): Task<void>;
}

export function log(message: string, ...parts: Slice<string>): Task<void>;
export function info(message: string, ...parts: Slice<string>): Task<void>;
export function warn(message: string, ...parts: Slice<string>): Task<void>;
export function error(message: string, ...parts: Slice<string>): Task<void>;
export function debug(message: string, ...parts: Slice<string>): Task<void>;
export function trace(message: string, ...parts: Slice<string>): Task<void>;
export function dir(message: string): Task<void>;
export function assert(condition: boolean, message: string, ...parts: Slice<string>): Task<void>;
export function count(label: string): Task<void>;
export function countReset(label: string): void;
export function group(label: string, ...parts: Slice<string>): Task<void>;
export function groupEnd(): Task<void>;
export function time(label: string): void;
export function timeLog(label: string, ...parts: Slice<string>): Task<void>;
export function timeEnd(label: string): Task<void>;
export function clear(): Task<void>;
```

Dependency: all `...parts: Slice<string>` signatures use the upcoming language rest parameter; they replace the draft's `logLines` workaround and are not implementable before the feature lands. All options fields and nullable parameters use `null` for "not set / Node default"; `ConsoleOptions` has no stored array.

### Behavior and contract

- `Console` writes to the supplied shared `Writable` writers: `log`, `info`, `dir`, `group` and `time*` go to `stdout`; `warn`, `error` and `trace` go to `stderr`. A `null` writer selects the process output of that kind through `node:process`'s `WriteStream.writable()`. `write(text)` sends text without a trailing newline; the message methods append one newline. Output is formatted by the text formatter in `src/console/format.ts`: parts are combined with `node:util`'s text format, so `%s`/`%d`/`%i`/`%f`/`%o`/`%O`/`%%` work for text parts and extra parts are space-separated. There is no arbitrary object inspection and no `%j` JSON formatting.
- Every writing method returns `Task<void>` because the shared writer's `writeText` returns `Task<void>`; the task completes after the write is delivered. The `...parts: Slice<string>` inputs are formatted synchronously to form the line before the returned task is created, so no slice is borrowed across an await. `Console` never throws before returning a task. With `ignoreErrors: true`, a writer failure is swallowed inside the task and the task resolves; with `false` (or `null`, the default), the task fails with the writer's Node code at the start of the message. `Console` never closes a caller-supplied writer; the default process writers never close process-wide stdio.
- `colorMode` is `"auto"`, `"always"` or `"never"`; `null` means Node's default `"auto"`. Other text fails at construction with `ERR_INVALID_ARG_VALUE`. `auto` inserts colours only when the destination is a terminal; with text-only parts, colour is applied where Node's formatter colours an inspected value, and plain text is otherwise unchanged.
- `assert(condition, message, ...parts)` writes an `Assertion failed` line to `stderr` when `condition` is false and nothing when true; an empty message uses the default text. `count` increments and writes the current count; `countReset` (no output, returns `void`) resets an existing counter and is a no-op for an absent label. `group`/`groupEnd` add and remove an indentation level. `time` records a monotonic start with no output; `timeLog` writes the elapsed milliseconds plus optional formatted text; `timeEnd` writes the elapsed time and removes the timer. A missing timer label in `timeLog`/`timeEnd` fails the returned task with `ERR_INVALID_ARG_VALUE`; after `timeEnd` the label is gone, so a second `timeEnd` fails the same way. `clear` writes Node's clear output to the writer.
- `trace(message, ...parts)` writes `Trace: <message>` to `stderr`; no platform stack trace is read or printed. `dir(message)` writes the text representation to `stdout`.
- Global functions are typed convenience wrappers over one lazily created default `Console`; they share counter, group and timer state with all global calls in the same process. Nothing is written at import and no console object is created until the first call.
- Errors are `Error` values whose message starts with the Node code. No `any`, no raw console object and no platform stream type appears in the form.

### Omissions

- Arbitrary object formatting and `%`-inspection of objects in `console.log`/`console.dir`: the form takes text parts; programs use `node:util`'s typed `format`/`inspect` before calling `Console`.
- `console.table`, `console.profile`, `console.profileEnd`, `console.timeStamp` and `console.context`: table formatting, profiling and timestamps bind to V8/diagnostic tooling and are not portable.
- `Console` constructor's `'use strict'` colour string, `inspectOptions`, `groupIndentation` and `Console` as a callable without `new`: arbitrary formatting options are omitted; the class exposes the portable fields above.
- `console.trace` stack frames: stack introspection is not part of the portable form; the text line is still written to `stderr`.
- `console.clear` on non-TTY output: the wrapper follows Node's clear output; programs that capture deterministic text should not call it.
- A default export object and the draft `logLines` method: the library form uses named functions and the class; rest parameters replace `logLines`.

### Tests

`console-log-text`, `console-log-format-parts`, `console-info-debug-text`, `console-warn-error-stderr`, `console-write-no-newline`, `console-assert-false-writes`, `console-assert-true-silent`, `console-count-increment`, `console-count-reset`, `console-count-reset-absent`, `console-group-indent`, `console-group-end`, `console-time-roundtrip`, `console-time-log-message`, `console-time-end-twice-error`, `console-time-missing-label-error`, `console-color-mode-invalid`, `console-color-mode-always-text`, `console-custom-writable-output`, `console-custom-writable-not-closed`, `console-ignore-errors-true`, `console-ignore-errors-false`, `console-trace-stderr-no-stack`, `console-lazy-global-no-write-on-import`.
