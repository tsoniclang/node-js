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
export function createInterface(options: owned<ReadLineOptions>): Interface;
```

Both factories consume the source and optional sink, including when they arrive
inside options. Copy a copyable stream first to keep using it elsewhere. Closing
the interface stops further reads and leaves the underlying streams open.

Node readline owns UTF-8 decoding, split CRLF, EOF, history, tab expansion,
terminal editing and cursor preservation. Set terminal explicitly for a
terminal sink. A plain WritableSink has no terminal metadata and defaults to
line mode. crlfDelay accepts the full uint32 range in milliseconds, with Node's
100 ms floor. The editor compares elapsed time without scheduling a timer. tabSize must be positive. Invalid ranges fail synchronously.
The prompt defaults to `> `. A question writes its query without changing
the configured prompt. Prompt and edit output go to the sink in order.
The reader and its asynchronous output observer share the reader's ended
flag. After interface close, prompt writes already in flight can finish on
a retained output. If the caller also closes that output, an interrupted
prompt write belongs to teardown. A write failure while the reader is
live and unrelated failures during teardown still reach the error handler.
Cancelling an outstanding write on interface close would break a shared
output that the caller keeps using.

Only one lines sequence can be active per interface. A second fails with
ERR_INVALID_STATE. The sequence yields lines without terminators and ends
normally on input EOF. On JavaScript the owner calls `pause()` to stop reading.
Dropping an iterator alone does not stop a pending read.
A later sequence can resume reading. Explicit close wakes
waiters with ERR_USE_AFTER_CLOSE and cancels pending callbacks. A read failure
fails waiting tasks and iteration. A callback receives the next line once
on the program thread. Uncaught callback failures follow Node error delivery.
A question stays pending until an answer, an error or explicit close.

The source owner in `src/readline/input.ts` starts a single pump.
A pause prevents another read. A JavaScript promise already running
may complete. Hold that answer until resume, or discard it on close.
Resume wakes the same pump if it is active. Otherwise it starts a new
one. Observe the promise through the existing event transport. Never
discard a task handle to cancel a promise. The pump and the delivery
queue are shared with Mojo.

## Bounded line input

Send one nonempty list of complete lines per editor operation through
the existing event channel. The sequence and questions share an
immutable batch. A pending question takes its first line. The sequence
yields every line in order. An empty batch marks the end or an error.

Count lines waiting for the single sequence. At 1,024 or more, stop
requesting input until taking a batch brings the count below 1,024.
The reader can hold one batch being consumed and the result of the
last read beyond this threshold. Direct calls to `write` remain
synchronous. Use the existing single-waiter signal to resume the pump.
Releasing the sequence clears the count and pauses the pump.
Check that a slow reader stopping at ten lines leaves unread input,
then drain another source through repeated stops to EOF.

## Ownership and platform operations

The private editor in src/readline/platform.mjs accepts bytes or text
and returns completed lines and rendered text from the host interface.
The editor consumes each chunk returned by the source. The platform
adapter routes output tasks through the event delivery owner.
The editor factory takes one record of settings. Its JavaScript constructor
borrows the record for the call.
It retains no program source, sink or task. Tsonic owns the read task,
output queue and the registered listeners through node:events. The generator
and the callback and task wrappers share one implementation. Explicit close stops the reader without ending a shared stream.

The deferred answer in `invokeLater` keeps one callback. End it in
the same microtask after invocation, even if the callback throws.

The interface exposes neither platform event maps nor key bindings. Tab
completion callbacks, signal hooks, saved history, descriptors, and the
symbol iterator are outside this surface. Use lines for iteration and
node:tty for cursor and screen operations.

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
export function createInterface(options: owned<ReadLineOptions>): Interface;
```

Import ReadLineOptions from node:readline. Both interfaces share the same
editor and stream behavior. The promise form returns a Task for the next
line. EOF or explicit close before the answer fails it with ERR_USE_AFTER_CLOSE.

The InterfaceHandle constructor parameter is internal. No native object
crosses the public API. Installed tests in contract/cases/readline cover
both forms, prompt behavior, line endings, terminal editing, early exit,
invalid options, the maximum CRLF delay, unanswered questions at EOF,
errors and explicit cancellation. Immediate release of an unanswered
question or unused iterator belongs in the Mojo tests. A closed
interface ignores a prompt.


The installed client `readline/shutdown.ts` closes both kinds of interface
and their shared streams with pending prompts, in both orders. The client
`readline/prompts.ts` reads the rendered prompts and verifies the combined
input from `write` and the input stream.

A failing prompt sink reports its error to the uncaught exception listener
even though writing the prompt does not return a task.

When a question and a line iterator share an interface, both receive
the first answer. The iterator stays active for the next line.

### Files of readline

- `contract/cases/readline/shared.out`, `contract/cases/readline/shared.ts`
- `contract/cases/readline/output-failure.out`, `contract/cases/readline/output-failure.ts`
- `contract/cases/readline/cancel.out`, `contract/cases/readline/cancel.ts`
- `contract/cases/readline/close.out`, `contract/cases/readline/close.ts`
- `contract/cases/readline/history.out`, `contract/cases/readline/history.ts`
- `contract/cases/readline/inputerror.out`, `contract/cases/readline/inputerror.ts`
- `contract/cases/readline/lines.out`, `contract/cases/readline/lines.ts`
- `contract/cases/readline/options.out`, `contract/cases/readline/options.ts`
- `contract/cases/readline/pressure.out`, `contract/cases/readline/pressure.ts`
- `contract/cases/readline/prompts.out`, `contract/cases/readline/prompts.ts`
- `contract/cases/readline/question.out`, `contract/cases/readline/question.ts`
- `contract/cases/readline/restart.out`, `contract/cases/readline/restart.ts`
- `contract/cases/readline/shutdown.out`, `contract/cases/readline/shutdown.ts`
- `contract/cases/readline/split.out`, `contract/cases/readline/split.ts`
- `contract/cases/readline/terminal.out`, `contract/cases/readline/terminal.ts`
- `src/readline.ts`
- `src/readline/core.ts`
- `src/readline/engine.ts`
- `src/readline/handles.ts`
- `src/readline/input.ts`
- `src/readline/platform.mjs`, `src/readline/platform.rules.json`, `src/readline/platform.ts`
- `src/readline/promises.ts`
- `src/readline/state.ts`
