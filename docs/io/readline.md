# node:readline and node:readline/promises

## node:readline

```ts
export class ReadLineOptions {
    constructor(input: owned<ReadableSource>);
    input: ReadableSource;
    output: WritableSink | null;
    prompt: string | null;
    terminal: boolean | null;
    historySize: uint32 | null;
    removeHistoryDuplicates: boolean | null;
    crlfDelay: uint32 | null;
    tabSize: uint32 | null;
}

export class Interface {
    constructor(handle: owned<InterfaceHandle>);
    lines(): AsyncSequence<string>;
    question(query: string, callback: owned<(answer: string) => void>): void;
    prompt(preserveCursor: boolean): void;
    prompt(): void;
    setPrompt(prompt: string): void;
    getPrompt(): string;
    write(data: string): void;
    pause(): void;
    resume(): void;
    close(): void;
    isClosed(): boolean;
}

export function createInterface(input: owned<ReadableSource>, output: owned<WritableSink>): Interface;
export function createInterface(options: ReadLineOptions): Interface;
```

`ReadLineOptions` has its one home in `node:readline`; `node:readline/promises` imports the same type from there. `createInterface` wraps one input `Readable` and an optional output `Writable` from `node:stream`. The `Interface` owns a private native Node readline interface; it borrows the input/output handles for its lifetime and never closes them. `lines()` returns an `AsyncSequence<string>` of lines without the line endings, produced by a Tsonic async generator in `src/readline.ts` that awaits the bridge's `nextLine` operation; the native bridge never constructs an `AsyncSequence`. Only one `lines()` sequence may be active per interface (a second call throws `ERR_INVALID_STATE` or, if the first is closed, starts a new one). Closing the sequence pauses the interface and removes its wait; it does not close the interface. This depends on async generators (part 15); if library-produced `AsyncSequence<T>` is unavailable, `lines` is omitted and line delivery uses the remaining interface methods. `close()` ends the interface and any active lines sequence; `isClosed()` reports it. `pause()`/`resume()` stop and resume line delivery; `prompt()` writes the current prompt to `output` when one is configured. `question(query, callback)` writes `query` to output, waits for the next line, removes the one-shot line listener, and calls the `owned` callback on the program thread. The callback is called later by the library, must not throw, and its error is reported as an uncaught program error as in Node; a program that wants a task uses `node:readline/promises`. `write(data)` feeds text to the interface as if typed. `setPrompt`/`getPrompt` read and write the prompt string; `prompt(true)` preserves the cursor position. `crlfDelay` is milliseconds (0..2147483647); `historySize` and `tabSize` are counts; out-of-range values fail synchronously with `ERR_OUT_OF_RANGE`. `terminal` defaults to the input's terminal state via the native implementation; a program that needs a fixed value sets it.

**Omissions.** `readline.emitKeypressEvents`, keypress handling, `Interface` key bindings, tab completion (`completer` option and the `completion` event), `history` and `historySize` persistence to a file, `SIGINT`/`SIGTSTP` listener installation, `Terminal` class, `cursorTo`/`moveCursor`/`clearLine`/`clearScreenDown` (use `node:tty`), and `[Symbol.asyncIterator]` (use `lines()`) are omitted: symbols, subclass/prototype hooks, signal handlers and callback event maps are not in the form, and no measured program needs them. `question` with an abort signal is omitted (no `AbortSignal`; close the interface). `input` as a raw file descriptor or process.stdin with options only is omitted until `node:process` exposes a `Readable` stdin wrapper in its own lane; in this module input is always a `node:stream` `Readable`.

**JavaScript implementation and handles.** `src/readline.mjs` is needed for line event consumption (`lines`), one-shot `question` and feeding `interface.write` because `@types/node` exposes them through callback/event types with `any` payloads. Its operations are `create(input, output, options): NativeInterface`, `nextLine(native)` completing with a string or `null`, `closeLines(native): void`, `question(native, query, callback): void`, `close(native): void`, `pause(native): void`, `resume(native): void`, `writeInput(native, text): void`, `setPrompt(native, text): void`, `prompt(native, preserveCursor): void`, `getPrompt(native): string`, `isClosed(native): boolean`. The public wrappers declare `Task<string>`/`Task<string | null>` where waiting; native waits return Promises, and completion crosses the common JavaScript backend Task/Promise boundary per the shared design. The native interface object is held only in a private field of `Interface`; no id or handle escapes. `src/readline.rules.json` states `thread: program`, `requires: nothing`, `calls` (`later` for line/question callbacks), `accepts: passes` for `question` callbacks, `keeps: true` for callback inputs, `reenters: true`, `fails: true` where native can fail. Nothing runs at import time.

**Product files.**
```
src/readline.ts
src/readline/promises.ts
src/readline.mjs
src/readline.rules.json
```
`src/readline/promises.ts` imports `ReadLineOptions` and the shared interface types from `node:readline`; it creates no second native file.

**Error contract.** Construction option validation throws synchronously with `ERR_OUT_OF_RANGE`/`ERR_INVALID_ARG_VALUE`. `nextLine` failures (input error or interface close) settle the `AsyncSequence` step with the Node error; closing the sequence removes listeners. Calling `question` after `close()` throws `ERR_USE_AFTER_CLOSE` before writing; closing while a callback-form question is pending drops it (the callback form has no error delivery channel), while the `readline/promises` form settles its task with `ERR_USE_AFTER_CLOSE`.

**Tests** (`contract/cases/readline/`): `lines-basic`, `lines-crlf-and-eof`, `lines-break-pauses`, `close-ends-lines`, `prompt-write`, `question-callback`, `question-after-close`, `option-ranges`, `input-error`.

## node:readline/promises

```ts
export class Interface {
    constructor(handle: owned<InterfaceHandle>);
    lines(): AsyncSequence<string>;
    question(query: string): Task<string>;
    prompt(preserveCursor: boolean): void;
    prompt(): void;
    setPrompt(prompt: string): void;
    getPrompt(): string;
    write(data: string): void;
    pause(): void;
    resume(): void;
    close(): void;
    isClosed(): boolean;
}

export function createInterface(input: owned<ReadableSource>, output: owned<WritableSink>): Interface;
export function createInterface(options: ReadLineOptions): Interface;
```

`ReadLineOptions` is the class of `node:readline` and is imported from `./readline` in the implementation; it is not redeclared here. `Interface.lines()` is the same Tsonic async-generator sequence as in `node:readline`; the native bridge supplies only one-shot line waits. This is the same interface with `question(query)` returning `Task<string>` instead of a callback. The task settles with the next line, fails with the input error, and fails with `ERR_USE_AFTER_CLOSE` if `close()` is called while it is pending. Closing the task ends only the waiting; the one-shot listener is removed. All other behavior, limitations and bridge functions are identical. Tests reuse the `readline` cases with `question-task`, `question-closes-pending`, `question-input-error`, plus `create-options`.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/readline-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
