## node:querystring

Product tree:

    src/querystring.ts       public node:querystring
    docs/host/querystring.md

The parser, formatting and escaping operate on Tsonic text in this module. No platform import or native declaration is needed. Values are copied into value classes; no platform object is public.

```ts
export { QueryEntry } from "./url/parts";

export class QueryString {
    constructor(entries: Slice<QueryEntry>);
    get(name: string): string | null;
    getAll(name: string): string[];
    has(name: string): boolean;
    names(): string[];
    entries(): QueryEntry[];
    size(): uint32;
    toString(): string;
}

export class ParseOptions {
    constructor();
    maxKeys: uint32 | null;
    decodeURIComponent: boolean | null;
}

export class StringifyOptions {
    constructor();
    encodeURIComponent: boolean | null;
}

export function parse(text: string): QueryString;
export function parse(text: string, options: ParseOptions): QueryString;
export function stringify(query: QueryString): string;
export function stringify(query: QueryString, options: StringifyOptions): string;
export function escape(text: string): string;
export function unescape(text: string): string;
```

### Behavior and contract

- `parse` splits on `&`, then on the first `=`; a repeated name keeps all values in insertion order. A name without `=` has value `""`. An empty name is allowed as Node allows. `get` returns the first value or `null`; `getAll` returns an empty array when absent; `has` checks key presence including an empty value; `size()` is the number of distinct names; `names()` and `entries()` return copies in insertion order. `toString()` returns `stringify(this)`.
- `ParseOptions` fields are optional: `null` means Node's default (`maxKeys` default 1000, `decodeURIComponent` default true). `maxKeys: 0` means unlimited; `maxKeys` is `uint32` and Node validates the value (`ERR_INVALID_ARG_VALUE`/`ERR_OUT_OF_RANGE` as Node gives); no wrapper-invented upper cap is added. `decodeURIComponent: false` leaves percent sequences undecoded. Empty segments count toward maxKeys and create no entries. An incomplete percent triplet remains literal. Invalid UTF-8 in percent bytes becomes U+FFFD.
- `StringifyOptions.encodeURIComponent` null means Node default `true`; `true` uses `escape` for names and values, `false` emits names and values as given. `stringify` emits `name=value` pairs joined by `&`; names are grouped in first insertion order and repeated values keep their order; an empty `QueryString` returns `""`.
- `QueryString` copies the entries passed to its constructor (a synchronous `Slice<QueryEntry>` input; no slice is stored) and is immutable afterwards. `entries()` and `names()` return copies. `QueryEntry` is a value class with copied text.
- `escape` is the legacy encoder and `unescape` the legacy decoder used by Node's `querystring`; `unescape` leaves malformed sequences as literal text, as Node does. Names and values are text, not byte arrays.
- No I/O occurs and nothing runs at import time. Errors are `Error` values whose message starts with the Node code.

### Omissions

- The Node plain-object return value of `parse` (`Record<string, string | string[]>`): arbitrary keys and mixed value shapes cannot be expressed safely; `QueryString` keeps names and insertion order with typed methods.
- `querystring.decode` and `querystring.encode` aliases: the canonical names `parse`/`stringify` are exported; aliases add no capability.
- Raw byte output or `Buffer` inputs: the form is text; Node computes percent escapes over UTF-8 internally.
- `maxKeys` values outside `uint32` and negative values: not representable or rejected by Node's range; no extra wrapper cap.
- A mutable `QueryString`/object indexer: the value is immutable and copied; mutation-style callers update entries and construct a new value.

### Tests

`querystring-parse-basic`, `querystring-parse-repeated`, `querystring-parse-empty-name`, `querystring-parse-no-equals`, `querystring-parse-max-keys`, `querystring-parse-max-keys-unlimited`, `querystring-parse-invalid-percent`, `querystring-parse-decode-disabled`, `querystring-parse-null-options`, `querystring-stringify-basic`, `querystring-stringify-repeated`, `querystring-stringify-empty`, `querystring-stringify-encode-disabled`, `querystring-stringify-null-options`, `querystring-escape-roundtrip`, `querystring-unescape-legacy`, `querystring-copy-immutability`, `querystring-size-distinct-names`, `querystring-to-string`, `querystring-no-import-side-effect`.
