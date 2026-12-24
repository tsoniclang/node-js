## node:util

Product tree:

    src/util.ts          public node:util
    docs/host/util.md

No native file; all operations are described Node calls over the bare name `"util"`. No internal file is needed. `node:util/types` has no module in this library (see `docs/host/util-types.md`).

```ts
export class FormatOptions {
    constructor();
    colors: boolean | null;
    depth: int32 | null;
    showHidden: boolean | null;
    compact: boolean | null;
    breakLength: int32 | null;
    maxArrayLength: int32 | null;
    maxStringLength: int32 | null;
    sorted: boolean | null;
    getters: boolean | null;
    numericSeparator: boolean | null;
}

export class ParseArgsOption {
    constructor(type: string);
    type: string;
    short: string | null;
    multiple: boolean | null;
    default: string | null;
}

export class ParseArgsOptionsConfig {
    constructor(options: Map<string, ParseArgsOption>);
    readonly options: Map<string, ParseArgsOption>;
    allowPositionals: boolean | null;
    strict: boolean | null;
}

export class ParseArgsResult {
    constructor(values: Map<string, string[]>, positionals: string[]);
    readonly values: Map<string, string[]>;
    readonly positionals: string[];
    get(name: string): string | null;
    getAll(name: string): string[];
}

export class TextEncodeIntoResult {
    constructor(read: uint32, written: uint32);
    readonly read: uint32;
    readonly written: uint32;
}
export class TextEncoder {
    constructor();
    readonly encoding: string;
    encode(text: string): uint8[];
    encodeInto(text: string, destination: mut<Slice<uint8>>): TextEncodeIntoResult;
}

export class TextDecoder {
    constructor(label: string | null, fatal: boolean | null, ignoreBOM: boolean | null);
    readonly encoding: string;
    readonly fatal: boolean;
    readonly ignoreBOM: boolean;
    decode(this: mut<TextDecoder>): string;
    decode(this: mut<TextDecoder>, data: Slice<uint8>): string;
    decode(this: mut<TextDecoder>, data: Slice<uint8>, stream: boolean): string;
}

export function format(template: string, ...parts: Slice<string>): string;
export function formatWithOptions(options: FormatOptions, template: string, ...parts: Slice<string>): string;
export function inspect(value: string): string;
export function inspect(value: string, options: FormatOptions): string;
export function inspect(value: Slice<uint8>): string;
export function inspect(value: Slice<uint8>, options: FormatOptions): string;
export function inspect(value: Slice<float64>): string;
export function inspect(value: Slice<float64>, options: FormatOptions): string;
export function isDeepStrictEqual(actual: string, expected: string): boolean;
export function isDeepStrictEqual(a: Slice<uint8>, b: Slice<uint8>): boolean;
export function stripVTControlCharacters(text: string): string;
export function toUSVString(text: string): string;
export function styleText(format: string, text: string): string;
export function styleText(formats: Slice<string>, text: string): string;
export function parseEnv(content: string): Map<string, string>;
export function parseArgs(config: ParseArgsOptionsConfig, args: Slice<string>): ParseArgsResult;
```

### Behavior and contract

- `format` and `formatWithOptions` take one template and a rest list of text parts (`...parts: Slice<string>`). Dependency: the upcoming language rest parameter over `Slice<string>`. Supported placeholders for text parts are `%s`, `%d`, `%i`, `%f`, `%o`, `%O` and `%%`. `%d`/`%i`/`%f` parse the text as a number and leave the original text when it is not a number; `%s` is identity; `%o`/`%O` format the text as Node's `inspect` formats a string (`options` of `formatWithOptions` applies to those and to extra parts). Extra parts after the template are appended separated by one space. `%j` is omitted because there is no JSON facility in the language or libraries. Option fields that are `null` mean Node's default; an invalid numeric range (for example `depth < -1`) fails with `ERR_OUT_OF_RANGE`.
- `inspect`, `inspect` and `inspectNumbers` return a text representation for one typed value only; they do not accept arbitrary object trees. `inspect` quotes the string as Node's string styling does; bytes are shown as Node shows a byte array; numbers are shown as Node shows an array of numbers. `colors: true` emits ANSI colour codes for the given value; callers needing plain text set `colors: false` or leave it `null` with no colour terminal. `options: null` uses Node defaults.
- `isDeepStrictEqual` compares two texts by exact code units; `isDeepStrictEqualBytes` compares byte content. Object graph comparison is omitted because arbitrary reflection is outside the form; structured values are compared field by field by the program.
- `TextEncoder` encodes UTF-8: `encode(text)` returns owned `uint8[]`; an unpaired surrogate becomes U+FFFD as the Encoding Standard says. `encoding` is `"utf-8"`. `TextDecoder(label, fatal, ignoreBOM)` accepts the fixed labels `"utf-8"`, `"utf8"`, `"utf-16le"`, `"utf-16be"`, `"latin1"`, `"ascii"` and `"windows-1252"`; a `null` label means `"utf-8"`, and null `fatal`/`ignoreBOM` mean `false`. An unknown label fails at construction with `ERR_ENCODING_NOT_SUPPORTED`. `fatal: true` fails with `ERR_ENCODING_INVALID_ENCODED_DATA` on malformed input. `decode` consumes a synchronous `Slice<uint8>` and returns an owned `string`; no streaming decode option is offered.
- `parseArgs` implements Node's text option parser. Each `ParseArgsOption.type` is `"string"` or `"boolean"`; any other text fails with `ERR_INVALID_ARG_VALUE`. `short` is one character or `null`; `multiple` is `boolean | null`; `default` is text or `null`. `allowPositionals`/`strict` null use Node defaults (`true` and `true`). The `options` map and its entries are copied at call time. An unknown flag with `strict: true` fails with `ERR_PARSE_ARGS_UNKNOWN_OPTION`; a missing value fails with `ERR_PARSE_ARGS_INVALID_OPTION_VALUE`; an unexpected positional with `allowPositionals` false fails with `ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL`. `values` keeps all values as text arrays (a boolean option present is `"true"`, absent is no entry unless a default text is set); `positionals` keeps positional text. `args` is the argument list after the executable and script, as Node's `parseArgs` expects.
- `stripVTControlCharacters` removes ANSI escape sequences; `toUSVString` replaces lone surrogates with U+FFFD. Both return new text.
- No import-time work; no I/O; errors are `Error` values whose message starts with the Node code.

### Omissions

- `util.inspect` for arbitrary objects, `util.inspect.custom` and `%`-formatting of arbitrary values (`%j` included): arbitrary reflective object shapes and JSON are outside the form; typed `inspect`/`inspect`/`inspectNumbers` and text formatting are offered.
- `util.types` predicates: no module is offered; see `docs/host/util-types.md` for why no platform object kind can cross the form.
- `TextDecoder` streaming (`decode` with partial input) and additional encodings beyond the fixed label list: stateful streaming decode and platform-specific encodings are not in the fixed form.
- `util.promisify`, `util.callbackify` and `util.deprecate`: they rewrite arbitrary-arity Node-style callbacks and return function values with preserved argument lists; Tsonic functions are typed and this library already uses `Task<T>`, so callers use the module's task form directly. Offering them only for zero-argument functions would be an artificial limitation and a generic callback-shape form would need untyped `Unknown` arguments.
- `util.parseEnv`, `util.getSystemErrorName`/`getSystemErrorMessage`, `util.inherits`, `util.aborted`, `util.log`, `util.debuglog`, `util.styleText` and `util.getCallSites`: environment parsing belongs to `node:process`; error names and prototype/debug helpers are platform or tooling specific; styling is formatting policy.
- `util.parseArgs` defaults of boolean type or array type and non-text values: the portable result is text; defaults are text or `null` and callers convert booleans themselves (a present boolean flag is `"true"`).

### Tests

`util-format-percent-s`, `util-format-percent-numbers`, `util-format-percent-inspect`, `util-format-percent-percent`, `util-format-extra-args`, `util-format-options-depth`, `util-format-options-invalid`, `util-format-no-json-placeholder`, `util-inspect-text`, `util-inspect-bytes`, `util-inspect-numbers`, `util-deep-equal-text`, `util-deep-equal-bytes`, `util-strip-vt`, `util-to-usv-string`, `util-text-encoder-encode`, `util-text-decoder-utf8`, `util-text-decoder-fatal`, `util-text-decoder-unknown-label`, `util-text-decoder-null-label-default`, `util-parse-args-string`, `util-parse-args-boolean-text`, `util-parse-args-multiple`, `util-parse-args-short`, `util-parse-args-default`, `util-parse-args-strict-unknown`, `util-parse-args-missing-value`, `util-parse-args-positionals`, `util-parse-args-option-type-invalid`, `util-no-import-side-effect`.


### Portable policy and host operations

`src/util/args.ts` and `src/util/format.ts` implement parseArgs and
formatting in Tsonic. Incremental decoding retains incomplete input until
a flush. styleText applies the requested styles in order, rejecting an
unknown name with ERR_INVALID_ARG_VALUE. parseEnv produces a fresh map,
with the last occurrence of a name winning. Test streaming UTF-8, empty
input, invalid styles, quoted values, duplicates and comments. Use
`src/util.mjs` and its rules only for missing host bindings.
