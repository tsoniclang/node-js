# node:buffer

## node:buffer

```ts
export function alloc(size: uint32, fill: uint8): uint8[];
export function alloc(size: uint32): uint8[];
export function fromText(text: string, encoding: string): uint8[];
export function fromText(text: string): uint8[];
export function fromBytes(data: Slice<uint8>): uint8[];
export function byteLength(text: string, encoding: string): uint32;
export function byteLength(text: string): uint32;
export function concat(chunks: Slice<uint8[]>): uint8[];
export function compare(a: Slice<uint8>, b: Slice<uint8>): int32;
export function equals(a: Slice<uint8>, b: Slice<uint8>): boolean;
export function isAscii(data: Slice<uint8>): boolean;
export function isUtf8(data: Slice<uint8>): boolean;
export function transcode(source: Slice<uint8>, from: string, to: string): uint8[];
export function maxLength(): uint64;
export function stringMaxLength(): uint32;
```

**Behavior and ownership.** The public byte type is the language's `uint8[]`; `Buffer` is not exported as a class because Node's `Buffer` is a mutable `Uint8Array` subclass with shared views, and platform classes are not in the form. `alloc(size, fill)` returns a new owned `uint8[]` filled with `fill`; `alloc(size)` fills with zero. `size` above the native or language maximum fails with `ERR_OUT_OF_RANGE` before allocation; an allocation failure keeps Node's `ERR_MEMORY_ALLOCATION_FAILED`. `fromText` encodes with the given fixed encoding (`"utf8"` or `"utf16le"` or `"latin1"` or `"base64"` or `"hex"`); any other text is `ERR_INVALID_ARG_VALUE`. `fromBytes` copies the borrowed slice into a new owned array. `byteLength` returns the encoded length without allocating the result, and fails with `ERR_INVALID_ARG_VALUE` for an unknown encoding. `concat` copies chunks in order into one new array; an empty slice yields an empty array. `compare` lexicographically compares bytes and returns `-1`, `0` or `1`; `equals` reports equal contents. `isAscii` and `isUtf8` validate the whole borrowed slice. `transcode` converts between `"utf8"`, `"utf16le"` and `"latin1"` synchronously and returns an owned result; unsupported pairs fail with `ERR_INVALID_ARG_VALUE`. `maxLength` and `stringMaxLength` read Node's platform limits as functions because a module runs nothing when loaded.

**Errors.** Synchronous functions throw `Error` before returning; async forms are not part of this module (Node's buffer operations are synchronous). Unknown encodings use `ERR_INVALID_ARG_VALUE`; sizes out of range use `ERR_OUT_OF_RANGE`; a native allocation failure uses Node's code. A slice input is borrowed only for the call and never retained; results are owned by the caller.

**Omissions.**
- `Buffer` class, `Buffer.from`, `Buffer.allocUnsafe`, `Buffer.allocUnsafeSlow`, `Buffer.isBuffer`, `Buffer.prototype` methods, `Uint8Array` views (`subarray`, `slice` share memory), `DataView`, `TypedArray` forms, `SlowBuffer`: platform classes and aliasing/mutable views are not in the form; explicit `uint8[]` copies and slices in the language replace them. Compiler request if zero-copy views are needed: a language-owned bytes view with explicit borrow origins.
- Encodings outside the fixed list above (`ucs2`, `binary`, `ascii`, `base64url`, `utf16be`): the form's fixed list is checked here and passed as literals to Node; unsupported encodings fail rather than silently passing a runtime decision.
- `constants` object (`MAX_LENGTH`, `MAX_STRING_LENGTH`, `INSPECT_MAX_BYTES`, `kMaxLength`, `kStringMaxLength`), `INSPECT_MAX_BYTES` setter: read as functions `maxLength`/`stringMaxLength`; inspection constants are diagnostic only.
- `resolveObjectURL`, `Blob`, `File`, `atob`, `btoa`, `blob` helpers: browser/URL platform types and global web classes outside the form; no program need.
- `buffer.transcode` streaming/callback form and `isUtf8` for shared `ArrayBuffer`: no `ArrayBuffer` type in the form; slice input covers owned bytes.

**Product files.**
```
src/buffer.ts
src/buffer.mjs
src/buffer.rules.json
```

**JavaScript implementation.** Use the bare buffer module for exact signatures. Use the paired native file for Buffer static overloads and view conversions absent from descriptions. Expose ordinary owned bytes and read the host maximum without narrowing. Encoding selection belongs to Tsonic.

**Tests** (`contract/cases/buffer/`): `alloc-fill-zero`, `alloc-range`, `from-text-encodings`, `from-bytes-copies`, `byte-length`, `concat-order-and-empty`, `compare-equals`, `is-ascii-utf8`, `transcode-utf8-latin1`, `bad-encoding`, `max-length-positive`.
