## node:assert

Product tree:

    src/assert.ts            public node:assert
    src/assert/strict.ts     public node:assert/strict
    docs/host/assert.md

Use only Tsonic operations. Both modules share the same implementations and defined failure messages.

```ts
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
```

## node:assert/strict

Same module form with the strict names. It exports no default object and no duplicate class.

```ts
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
```

### Behavior and contract

- Every assertion returns normally on success and throws a language `Error` on failure. A null or empty `message` uses Node's generated message; the thrown text is prefixed with `ERR_ASSERTION: ` (and the Node-generated or supplied message follows) so every failure begins with the code, matching the library error rule. `fail(null)` / `fail(message)` always throws and is typed `never`; `ifError(null)` returns and any text throws with `ERR_ASSERTION: ` and that text. Node's structured error fields (`actual`, `expected`, `operator`, `generatedMessage`) are not exposed as a class.
- Text comparisons use exact code-unit comparison; `equal` and `strictEqual` are the same for texts, `notEqual` and `notStrictEqual` their negation. `strictEqual` compares `int32` identity because a single text signature cannot compare typed numbers. `equal` and `deepStrictEqual` compare byte content and report the first differing index in the generated message. `deepStrictEqual` compares whole texts; object graph comparison is omitted, so structured values are compared field by field or via bytes. The `assert/strict` `equal` is `strictEqual`, its `notEqual` is `notStrictEqual`, its `deepEqual` is `deepStrictEqual`, and its byte forms are `equal`/`deepEqual` with the same rules.
- `match`/`doesNotMatch` use a `RegExp` built from the supplied pattern text with no flags; a malformed pattern fails with `ERR_INVALID_ARG_VALUE` (the wrapper catches the RegExp construction failure and throws the coded error). No RegExp handle is public. `throws`/`doesNotThrow` run the callback synchronously during the call; `throws` fails with `ERR_ASSERTION` when no error is thrown; `throwsCode` requires the thrown error's text to start with the given code. `doesNotThrow` returns on normal completion and fails with `ERR_ASSERTION` when the callback throws.
- `rejects`/`doesNotReject` take an `owned` callback and return `Task<void>`; the callback is retained until the task settles and is called once. A synchronous throw from the callback is handled as a rejection inside the task; the call never throws before returning the task. `rejects` requires the task to fail and fails with `ERR_ASSERTION` if it resolves; `rejectsCode` requires the failure text to start with the code. `doesNotReject` requires the task to resolve. No timer is created by the wrapper.
- The module has no callable default export and runs nothing at import; no I/O is performed. `node:assert/strict` shares the same behavior and error code.

### Omissions

- `assert.AssertionError` as a thrown platform class or as a constructible value class: Tsonic failures are `Error` with coded text; the public form does not expose platform exception classes. The `actual`, `expected`, `operator`, `generatedMessage`, `cause` and `diff` fields are therefore omitted; the code and generated/supplied message are in the error text.
- `assert.throws`/`doesNotThrow` with an error class, validation predicate, options object or validation object; `assert.rejects` with a validation object: class identity and arbitrary predicate/object shapes are not in the portable form; the callback form and `throwsCode`/`rejectsCode` cover code checks.
- `assert.deepStrictEqual`/`partialDeepStrictEqual` on arbitrary objects, Maps, Sets, Dates and typed arrays: reflection is omitted; texts and bytes are compared.
- `assert.match` with RegExp flags or an existing RegExp handle: the form takes pattern text only and builds an unflagged matcher.
- `assert.strict` default export object, `assert.callback`/`assert.callbackify` promise helpers and `assert.partialDeepStrictEqual`: not part of the named-function module form.
- `AssertionErrorOptions` and `AssertOptions` from the draft: not public without an error class or validation options; removed as dead types.

### Tests

`assert-ok-true`, `assert-ok-false-error`, `assert-ok-message`, `assert-ok-null-message-generated`, `assert-deep-equal-generated-message`, `assert-equal-text`, `assert-equal-bytes`, `assert-equal-bytes-first-diff`, `assert-not-equal-text`, `assert-strict-equal`, `assert-strict-equal-numbers`, `assert-deep-strict-equal-text`, `assert-deep-strict-equal-bytes`, `assert-not-deep-strict-equal`, `assert-match-basic`, `assert-match-invalid-pattern`, `assert-does-not-match`, `assert-throws-throws`, `assert-throws-no-throw-fails`, `assert-throws-code`, `assert-throws-code-mismatch`, `assert-does-not-throw`, `assert-does-not-throw-fails`, `assert-rejects-resolves`, `assert-rejects-rejects-fails`, `assert-rejects-sync-throw`, `assert-rejects-code`, `assert-does-not-reject`, `assert-fail-never`, `assert-if-error-null`, `assert-if-error-text`, `assert-error-text-starts-code`, `assert-strict-equal-is-strict`, `assert-strict-deep-equal`, `assert-strict-rejects`, `assert-strict-equal-bytes`, `assert-no-import-side-effect`.
