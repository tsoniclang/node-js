## node:url

Product tree:

    src/url.ts              public node:url
    src/url/params.ts       internal: converts URL/URLSearchParams values to and from the described Node URL classes
    src/url.mjs, src/url.rules.json    calls missing from descriptions
    docs/host/url.md

`src/url/params.ts` is listed in `tsonic.json` `internal`. The Node `URL`/`URLSearchParams` classes are held privately inside the wrapper classes. `URL` and `URLSearchParams` are Tsonic handles, not Node classes; no platform URL type appears in a public signature.

```ts
export class QueryEntry implements Copyable {
    constructor(name: string, value: string);
    readonly name: string;
    readonly value: string;
}

export class URLSearchParams {
    constructor(init: string | null);
    append(name: string, value: string): void;
    delete(name: string): void;
    get(name: string): string | null;
    getAll(name: string): string[];
    has(name: string): boolean;
    hasValue(name: string, value: string): boolean;
    set(name: string, value: string): void;
    sort(): void;
    size(): uint32;
    toString(): string;
    names(): string[];
    values(): string[];
    entries(): QueryEntry[];
}

export class URL {
    constructor(input: string, base: string | null);
    origin(): string;
    searchParams(): URLSearchParams;
    href(): string;
    setHref(value: string): void;
    protocol(): string;
    setProtocol(value: string): void;
    username(): string;
    setUsername(value: string): void;
    password(): string;
    setPassword(value: string): void;
    host(): string;
    setHost(value: string): void;
    hostname(): string;
    setHostname(value: string): void;
    port(): string;
    setPort(value: string): void;
    pathname(): string;
    setPathname(value: string): void;
    search(): string;
    setSearch(value: string): void;
    hash(): string;
    setHash(value: string): void;
    toString(): string;
    toJSON(): string;
}

export class LegacyUrl {
    constructor(protocol: string | null, slashes: boolean | null, auth: string | null, host: string | null, port: string | null, hostname: string | null, hash: string | null, search: string | null, query: URLSearchParams | null, pathname: string | null, path: string | null, href: string | null);
    readonly protocol: string | null;
    readonly slashes: boolean | null;
    readonly auth: string | null;
    readonly host: string | null;
    readonly port: string | null;
    readonly hostname: string | null;
    readonly hash: string | null;
    readonly search: string | null;
    readonly query: URLSearchParams | null;
    readonly pathname: string | null;
    readonly path: string | null;
    readonly href: string | null;
}

export class HttpUrlOptions {
    constructor(protocol: string, hostname: string, port: string, path: string, auth: string | null);
    readonly protocol: string;
    readonly hostname: string;
    readonly port: string;
    readonly path: string;
    readonly auth: string | null;
}

export function parse(input: string, parseQueryString: boolean): LegacyUrl;
export function format(url: LegacyUrl): string;
export function resolve(from: string, to: string): string;
export function fileURLToPath(url: string): string;
export function pathToFileURL(path: string): URL;
export function urlToHttpOptions(url: URL): HttpUrlOptions;
```

### Behavior and contract

- `new URL(input, base)` is the single two-argument constructor: `base: null` requires an absolute URL, and a non-null base resolves a relative input; invalid input or base fails with `ERR_INVALID_URL`. `origin()` returns `"null"` for non-special schemes as the URL standard and Node do. `searchParams()` returns the live `URLSearchParams` handle: mutating it changes `search()`/`href()` on the next read, and `setSearch`/`setHref` changes it in return. `href()`, `protocol()`, `username()`, `password()`, `host()`, `hostname()`, `port()`, `pathname()`, `search()` and `hash()` are getter methods and each has a matching `set*` method because URL fields change their own interpretation. A setter that the URL standard rejects fails with `ERR_INVALID_URL` and leaves the URL value unchanged. `toString()` and `toJSON()` return `href()`.
- `new URLSearchParams(init)` takes a query string with or without a leading `?`; `null` means an empty parameter list. `append`, `set` and `delete` mutate the list; `get` returns the first value or `null`; `getAll` returns an empty array when absent; `has` checks a name and `hasValue` checks a name/value pair. `names()`, `values()` and `entries()` are snapshots in iteration order; `size()` is the number of entries. `sort()` sorts by UTF-16 code units of names. Encoding/decoding follows the URL standard (`+` is space in form encoding), and all names and values are text; no byte input is accepted.
- `fileURLToPath(url)` accepts only a `file:` URL text; another scheme fails with `ERR_INVALID_URL_SCHEME`. `pathToFileURL(path)` returns a `URL` whose `href()` is percent-encoded per the URL standard; a relative path is resolved against the current working directory. Windows drive letters and UNC paths follow Node's platform rules. No file is read and no network is accessed.
- `parse(input, parseQueryString)` parses with Node's legacy parser into `LegacyUrl`; when `parseQueryString` is true `query` is a live `URLSearchParams` and `search` keeps the raw text; when false `query` is `null`. `format(url)` builds the legacy URL text from `LegacyUrl` fields; `resolve(from, to)` resolves with Node's legacy URL resolver and returns text. `urlToHttpOptions(url)` copies protocol, hostname, port, path (pathname+search) and auth (from username/password, `null` when empty) for `node:http` consumers in the parent lane; it creates no request. `HttpUrlOptions` is a copied value class; `LegacyUrl` fields are copied at construction except the `query` handle, which is shared by identity as Node's live query object is.
- Nothing runs at import time and no function in this module performs I/O. Errors are `Error` values whose message starts with the Node code.

### Omissions

- `url.domainToASCII`/`domainToUnicode`: IDNA mapping tables are platform-runtime data and omitted; URL parsing already applies the URL standard's host handling for hosts the standard covers.
- `URL` constructor overloading and `URL.parse`/`URL.canParse` statics: the two-argument constructor with `base: string | null` covers absolute and relative cases; callers check validity by catching `ERR_INVALID_URL` or pre-checking with their own text rule. No `canParse` wrapper is added.
- `URLPattern`: a browser/Node pattern class with its own option surface; omitted from this URL module.
- `URLSearchParams` record/iterable/tuple initializers: arbitrary dynamic records are outside the form; callers construct empty/full text init and call `append` for pairs.
- `url.parse` accepting an existing `URL` object or returning Node's plain object shape: the form takes text and returns the typed `LegacyUrl` value class.
- `url.format` with WHATWG `URL` inputs and `url.resolve` with `URL` inputs: text inputs only; use `URL.href()`/`toString()` first.
- Percent-encoded byte sequences outside UTF-8 and non-UTF-8 string decoding options: the URL standard's UTF-8 replacement behavior is used, as Node does.

### Tests

`url-parse-absolute`, `url-parse-relative-base`, `url-parse-invalid`, `url-origin-special`, `url-origin-null`, `url-setters-roundtrip`, `url-sethref-invalid-no-change`, `url-searchparams-live`, `url-searchparams-append-get`, `url-searchparams-delete`, `url-searchparams-getall`, `url-searchparams-has-value`, `url-searchparams-set-sort`, `url-searchparams-size-entries`, `url-searchparams-plus-space`, `url-searchparams-init-string`, `url-searchparams-init-null-empty`, `url-file-url-to-path`, `url-file-url-wrong-scheme`, `url-path-to-file-url`, `url-path-to-file-url-relative`, `url-legacy-parse-query`, `url-legacy-parse-no-query`, `url-legacy-format-roundtrip`, `url-resolve-relative`, `url-to-http-options`, `url-to-json-href`, `url-no-import-side-effect`.
