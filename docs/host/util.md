## node:util

The private module `src/process/environment.ts` defines the environment entries used by parseEnv and process creation.

The public module is `src/util.ts`. The private modules in `src/util/`
own argument parsing, format strings and validation. `src/util/platform.ts` and its JavaScript companion bind
the Encoding API, convert dynamic environment entries to typed records
and apply explicitly requested styles. Strip terminal controls through
the exact bare `util` operation.
`src/util/inspect.ts` and its companion supply the ECMAScript numeric conversions that
accept a prefix or a complete number. `src/util/options.ts` owns the options and their record. The formatter chooses the conversion
and handles placeholders in Tsonic. It passes a typed record of the selected
options to the native inspection of a string, byte slice or number slice.
The adapter omits null fields, respects slice bounds and accepts no program
objects. The [typed predicates](util-types.md)
page explains why this library has no `node:util/types` module.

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

export class ParseArgsOption implements ImplicitlyCopyable {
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
    constructor(values: owned<Map<string, string[]>>, positionals: owned<string[]>);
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
export function isDeepStrictEqual(actual: Slice<uint8>, expected: Slice<uint8>): boolean;
export function stripVTControlCharacters(text: string): string;
export function toUSVString(text: string): string;
export function styleText(format: string, text: string): string;
export function styleText(formats: Slice<string>, text: string): string;
export function parseEnv(content: string): Map<string, string>;
export function parseArgs(config: ParseArgsOptionsConfig, args: Slice<string>): ParseArgsResult;
```

### Behavior and contract

- `format` and `formatWithOptions` take one template and a rest list of text parts (`...parts: Slice<string>`). Supported placeholders for text parts are `%s`, `%d`, `%i`, `%f`, `%o`, `%O` and `%%`. `%d` converts a complete number, `%i` parses an integer prefix and `%f` parses a floating-point prefix. Invalid conversions produce `NaN`. Negative zero prints as `-0`. `%s` is identity; `%o`/`%O` format the text as Node's `inspect` formats a string (`options` of `formatWithOptions` applies to those and to extra parts). Extra parts after the template are appended separated by one space. `%j` would require formatting arbitrary object graphs. JSON for declared types belongs to the separate `@tsonic/json` package. A null option uses Node's default. Node accepts negative depths and a zero break length. Pass the values unchanged so these options select abbreviated or multiline output.
- The typed `inspect` overloads return a text representation for one typed value only; they do not accept arbitrary object trees. `inspect` quotes the string as Node's string styling does; bytes are shown as Node shows a byte array; numbers are shown as Node shows an array of numbers. `colors: true` emits ANSI colour codes for the given value; callers needing plain text set `colors: false` or leave it `null` with no colour terminal. Omitting the options selects Node defaults.
- `isDeepStrictEqual` compares two texts by exact code units; its byte overload compares byte content. Object graph comparison is omitted because arbitrary reflection is outside the form; structured values are compared field by field by the program.
- `TextEncoder` encodes UTF-8: `encode(text)` returns owned `uint8[]`; input is scalar text under language part 18. `encoding` is `"utf-8"`. `TextDecoder(label, fatal, ignoreBOM)` accepts all encoding labels supported by Node on JavaScript and reports the canonical name. On Mojo, older encodings use the host ICU mapping. ISO-8859-16 and x-user-defined are unavailable there. This includes the aliases of UTF-8 and Windows-1252 and the UTF-16 labels. For example, `ascii` decodes byte 128 as the euro sign. The platform decoder resolves aliases, trims labels and rejects unsupported encodings. As in Node, a `null` label means `"utf-8"`, and null `fatal`/`ignoreBOM` mean `false`. An unknown label fails at construction with `ERR_ENCODING_NOT_SUPPORTED`. `fatal: true` fails with `ERR_ENCODING_INVALID_ENCODED_DATA` on malformed input. `decode(data, true)` consumes a `Slice<uint8>` during the call and retains incomplete input in decoder state. `decode()`, `decode(data)` and `decode(data, false)` flush that state. Each result is an owned `string`.
- `parseArgs` implements Node's text option parser. Each `ParseArgsOption.type` is `"string"` or `"boolean"`; any other text fails with `ERR_INVALID_ARG_VALUE`. `short` is one UTF-16 unit or `null`. If several descriptions share a short name, the first one wins, as with Node 26.13.1. In non-strict mode unknown flags and flags without a required value yield the text `true` unless they supply an inline value. The parser handles each option once; `multiple` is `boolean | null`; `default` is text or `null`. By default `strict` is true and `allowPositionals` is the inverse of `strict`. The configuration owns a snapshot of the options. A short option consumes its remaining characters verbatim. A separate option-like argument is ambiguous in strict mode and requires an inline value. The result owns its values and positional arguments. An unknown flag with `strict: true` fails with `ERR_PARSE_ARGS_UNKNOWN_OPTION`; a missing value fails with `ERR_PARSE_ARGS_INVALID_OPTION_VALUE`; an unexpected positional with `allowPositionals` false fails with `ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL`. `values` keeps all values as text arrays (a boolean option present is `"true"`, absent is no entry unless a default text is set); `positionals` keeps positional text. `args` is the argument list after the executable and script, as Node's `parseArgs` expects.
- `stripVTControlCharacters` removes ANSI escape sequences; `toUSVString` returns the input because all Tsonic strings already consist of Unicode scalars.
- No import-time work; no I/O; errors are `Error` values whose message starts with the Node code.

### Omissions

- `util.inspect` for arbitrary objects, `util.inspect.custom` and `%`-formatting of arbitrary values (`%j` included): arbitrary reflective object shapes and JSON are outside the form; the three `inspect` overload families accept text, bytes and numbers.
- `util.types` predicates: no module is offered; see `docs/host/util-types.md` for why no platform object kind can cross the form.
- `util.promisify`, `util.callbackify` and `util.deprecate`: they rewrite arbitrary-arity Node-style callbacks and return function values with preserved argument lists; Tsonic functions are typed and this library already uses `Task<T>`, so callers use the module's task form directly. Offering them only for zero-argument functions would be an artificial limitation and a generic callback-shape form would need untyped `Unknown` arguments.
- `util.getSystemErrorName`/`getSystemErrorMessage`, `util.inherits`, `util.aborted`, `util.log`, `util.debuglog` and `util.getCallSites`: error names and prototype/debug helpers are platform or tooling specific.
- `util.parseArgs` defaults of boolean type or array type and non-text values: the portable result is text; defaults are text or `null` and callers convert booleans themselves (a present boolean flag is `"true"`).

### Tests

The installed programs under `contract/cases/util` cover argument parsing
and defaults, environment input, typed inspection, numeric substitution,
slices, styling, Unicode encoding and streaming decode. The following
list describes the individual behaviors checked by this family of tests.

`util-format-percent-s`, `util-format-percent-numbers`, `util-format-percent-inspect`, `util-format-percent-percent`, `util-format-extra-args`, `util-format-options-depth`, `util-format-options-break-length`, `util-format-no-json-placeholder`, `util-inspect-text`, `util-inspect-bytes`, `util-inspect-numbers`, `util-deep-equal-text`, `util-deep-equal-bytes`, `util-strip-vt`, `util-to-usv-string`, `util-text-encoder-encode`, `util-text-decoder-utf8`, `util-text-decoder-fatal`, `util-text-decoder-unknown-label`, `util-text-decoder-null-label-default`, `util-parse-args-string`, `util-parse-args-boolean-text`, `util-parse-args-multiple`, `util-parse-args-short`, `util-parse-args-default`, `util-parse-args-strict-unknown`, `util-parse-args-missing-value`, `util-parse-args-positionals`, `util-parse-args-option-type-invalid`, `util-no-import-side-effect`.


### Portable policy and host operations

The shared formatter sends the field code and text to `numericField` in
`src/util/inspect.ts`. JavaScript selects the host number conversion. Mojo
uses `float64.parse` for all three codes and drops the fraction for `%i`.

`src/util/args.ts` and `src/util/format.ts` implement parseArgs and
formatting in Tsonic. Incremental decoding retains incomplete input until
a flush. styleText applies the requested styles in order, rejecting an
unknown name with ERR_INVALID_ARG_VALUE. parseEnv produces a fresh map,
with the last occurrence of a name winning. Test streaming UTF-8, empty
input, invalid styles, quoted values, duplicates and comments. The native adapters supply the operations listed above.

The decoder, style and compression adapters use the same coded errors
in `src/events/transport.mjs`. Check a fatal decoder flush, encodings
with aliases, incomplete placeholders and strict prefix byte comparisons.

### Files of util

- `contract/cases/util/relaxed.out`, `contract/cases/util/relaxed.ts`
- `contract/cases/util/args.out`, `contract/cases/util/args.ts`
- `contract/cases/util/defaults.out`, `contract/cases/util/defaults.ts`
- `contract/cases/util/labels.out`, `contract/cases/util/labels.ts`
- `contract/cases/util/legacy.out`, `contract/cases/util/legacy.ts`
- `contract/cases/util/env.out`, `contract/cases/util/env.ts`
- `contract/cases/util/format.out`, `contract/cases/util/format.ts`
- `contract/cases/util/inspect.out`, `contract/cases/util/inspect.ts`
- `contract/cases/util/records.out`, `contract/cases/util/records.ts`
- `contract/cases/util/slices.out`, `contract/cases/util/slices.ts`
- `contract/cases/util/text.out`, `contract/cases/util/text.ts`
- `src/util.ts`
- `src/util/args.ts`
- `src/util/format.ts`
- `src/util/inspect.mjs`, `src/util/inspect.rules.json`, `src/util/inspect.ts`
- `src/util/options.ts`
- `src/util/platform.mjs`, `src/util/platform.rules.json`, `src/util/platform.ts`
