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
the interface cancels the read and leaves the underlying streams open.

Node readline owns UTF-8 decoding, split CRLF, EOF, history, tab expansion,
terminal editing and cursor preservation. Set terminal explicitly for a
terminal sink. A plain WritableSink has no terminal metadata and defaults to
line mode. crlfDelay is in milliseconds, at most 2147483647, with Node's
100 ms floor. tabSize must be positive. Invalid ranges fail synchronously.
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
normally on input EOF. Leaving the sequence releases its subscription
and pauses reading. A later sequence resumes reading. Explicit close wakes
waiters with ERR_USE_AFTER_CLOSE and cancels pending callbacks. A read failure
fails waiting tasks and iteration. A callback receives the next line once
on the program thread. Uncaught callback failures follow Node error delivery.
The task version removes its subscription on cancellation.

## Ownership and platform operations

The private editor in src/internal/readline-platform.mjs accepts bytes or text
and returns completed lines and rendered text from the host interface.
It retains no program source, sink or task. Tsonic owns the read task,
output queue and the registered listeners through node:events. The generator
and the callback and task wrappers share one implementation. An unread or
partly read sequence owns a guard for the subscription. Explicit close and
last-owner cleanup release the input task without ending a shared stream.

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
invalid options, errors and cancellation.


The installed client `readline/shutdown.ts` closes both kinds of interface
and their shared streams with pending prompts, in both orders. The client
`readline/prompts.ts` reads the rendered prompts and verifies the combined
input from `write` and the input stream.
