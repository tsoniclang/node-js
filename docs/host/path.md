## node:path

Product tree:

    src/path.ts              public node:path, host platform rules
    src/path/posix.ts        public node:path/posix, POSIX rules on every host
    src/path/win32.ts        public node:path/win32, Windows rules on every host
    src/path/parsed.ts       internal conversion to the single ParsedPath of node:path
    src/path.mjs, src/path.rules.json    host calls missing from descriptions
    src/path/posix.mjs, src/path/posix.rules.json    POSIX calls missing from descriptions
    src/path/win32.mjs, src/path/win32.rules.json    Windows calls missing from descriptions
    docs/host/path.md

`src/path/parsed.ts` is listed in `tsonic.json` `internal`. No native file; all calls go to the described `path`, `path/posix` and `path/win32` functions over the bare names `"path"`, `"path/posix"`, `"path/win32"`. Every other path helper is a thin conversion in those files.

```ts
// node:path
export class ParsedPath {
    constructor(root: string, dir: string, base: string, ext: string, name: string);
    readonly root: string;
    readonly dir: string;
    readonly base: string;
    readonly ext: string;
    readonly name: string;
}

export function basename(path: string): string;
export function basename(path: string, suffix: string): string;
export function delimiter(): string;
export function dirname(path: string): string;
export function extname(path: string): string;
export function format(path: ParsedPath): string;
export function isAbsolute(path: string): boolean;
export function join(...parts: Slice<string>): string;
export function matchesGlob(path: string, pattern: string): boolean;
export function normalize(path: string): string;
export function parse(path: string): ParsedPath;
export function relative(from: string, to: string): string;
export function resolve(...parts: Slice<string>): string;
export function sep(): string;
export function toNamespacedPath(path: string): string;
```

## node:path/posix

Same exports and signatures as `node:path`; every operation uses POSIX rules on every host. It is the module `node:path/posix`, not a `posix` namespace object on `node:path`.

```ts
export { ParsedPath } from "../path";

export function basename(path: string): string;
export function basename(path: string, suffix: string): string;
export function delimiter(): string;
export function dirname(path: string): string;
export function extname(path: string): string;
export function format(path: ParsedPath): string;
export function isAbsolute(path: string): boolean;
export function join(...parts: Slice<string>): string;
export function matchesGlob(path: string, pattern: string): boolean;
export function normalize(path: string): string;
export function parse(path: string): ParsedPath;
export function relative(from: string, to: string): string;
export function resolve(...parts: Slice<string>): string;
export function sep(): string;
export function toNamespacedPath(path: string): string;
```

## node:path/win32

Same exports and signatures as `node:path`; every operation uses Windows rules on every host. It is the module `node:path/win32`, not a `win32` namespace object on `node:path`.

```ts
export { ParsedPath } from "../path";

export function basename(path: string): string;
export function basename(path: string, suffix: string): string;
export function delimiter(): string;
export function dirname(path: string): string;
export function extname(path: string): string;
export function format(path: ParsedPath): string;
export function isAbsolute(path: string): boolean;
export function join(...parts: Slice<string>): string;
export function matchesGlob(path: string, pattern: string): boolean;
export function normalize(path: string): string;
export function parse(path: string): ParsedPath;
export function relative(from: string, to: string): string;
export function resolve(...parts: Slice<string>): string;
export function sep(): string;
export function toNamespacedPath(path: string): string;
```

### Behavior and contract

- `join` and `resolve` each have one signature, the rest parameter `...parts: Slice<string>`. The former one-to-eight overloads and a separate `parts: Slice<string>` overload are removed. Calls with one or more text arguments keep working through the rest form. Dependency: the upcoming language rest parameter `...parts: Slice<string>`; the signatures are not implementable before it lands.
- `node:path` uses the host platform rules; `node:path/posix` and `node:path/win32` use those platform rules regardless of host. The three modules have identical exports and signatures. `delimiter()` is `":"` under POSIX rules and `";"` under Windows rules; `sep()` is `"/"` under POSIX rules and `"\\"` under Windows rules. Values are functions because a module runs nothing at import.
- `parse` returns a `ParsedPath` value copied at construction. `format(parse(x))` is **not** a byte-for-byte round trip: repeated separators are normalized to one and a trailing separator is dropped when the last component is not the root, as Node's `parse` and `format` do. For example under POSIX `format(parse("a//b/"))` is `"a/b"` and `format(parse("/"))` is `"/"`. The design promises Node's result, not identity.
- `matchesGlob` returns Node's match result for the module's platform rules. The pattern text is passed unchanged to Node; the wrapper does not add its own glob parser and does not promise a particular validation code for malformed patterns. Invalid pattern syntax is whatever Node's `path.matchesGlob` returns or throws; a non-match is `false`.
- `toNamespacedPath` is identity under POSIX rules and applies Node's Windows namespaced-path conversion under Windows rules.
- `ParsedPath` has no platform fields and no methods; `format` accepts only this class. `parse` accepts only text.
- No operation reads file contents. Resolving a relative path uses the current directory. Empty and odd text follow Node (`dirname("")` is `"."`, `basename("a", "a")` is `""`, and a later absolute part in `join`/`resolve` follows Node's platform rules). No error is thrown for ordinary path text.

### Omissions

- `path.posix` and `path.win32` namespace properties on `node:path`: the same capability is provided as the subpath modules `node:path/posix` and `node:path/win32`, so no platform-namespace object or mixed-platform default is exposed.
- `path._makeLong` and other raw Node internals: not public operations.
- `Buffer` and `URL` path inputs: paths are text only, as in the existing form.
- Glob pattern options, `PathObject`-shaped plain object results and `parse` fields not listed in `ParsedPath`: Node's `ParsedPath` has exactly these five fields.
- A `format(parse(x))` round-trip guarantee: Node itself normalizes repeated and trailing separators; adding a wrapper rule to preserve them would change Node's result.

### Tests

`path-parse-format-roundtrip-normalizes` (repeated and trailing separators), `path-parse-root-ext-name`, `path-delimiter-sep`, `path-matches-glob-basic`, `path-matches-glob-nonmatch`, `path-to-namespaced-path`, `path-join-slice-rest`, `path-resolve-slice-rest`, `path-join-absolute-part`, `path-relative-empty`, `path-normalize-edge`, `path-empty-dirname`, `path-posix-sep-on-any-host`, `path-win32-sep-on-any-host`, `path-posix-vs-win32-is-absolute`, `path-posix-parse-format`, `path-win32-parse-format`, `path-posix-drive-not-root`, `path-win32-drive-root`, `path-no-import-side-effect`.
