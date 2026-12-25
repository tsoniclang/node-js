# node:buffer

## node:buffer

```ts
export class Buffer {
    private constructor();
    static alloc(size: uint32, fill: uint8): uint8[];
    static alloc(size: uint32): uint8[];
    static from(text: string, encoding: string): uint8[];
    static from(text: string): uint8[];
    static from(data: Slice<uint8>): uint8[];
    static byteLength(text: string, encoding: string): uint32;
    static byteLength(text: string): uint32;
    static concat(chunks: Slice<uint8[]>): uint8[];
    static compare(a: Slice<uint8>, b: Slice<uint8>): int32;
    static equals(a: Slice<uint8>, b: Slice<uint8>): boolean;
}
export function isAscii(data: Slice<uint8>): boolean;
export function isUtf8(data: Slice<uint8>): boolean;
export function transcode(source: Slice<uint8>, from: string, to: string): uint8[];
export function maxLength(): uint64;
export function stringMaxLength(): uint32;
```

### Values and failures

Buffer is a namespace of static operations on ordinary bytes. It has no
instances. All arrays returned belong to the caller. Synchronous inputs
are lent only for the call. Use the complete case-insensitive encoding list
and aliases from [StringDecoder](string_decoder.md). Reject an unknown
encoding with ERR_UNKNOWN_ENCODING. Transcoding follows the native pairs
for ASCII, UTF-8, UTF-16LE and Latin-1. A non-text transfer encoding
such as hex or base64 fails with ERR_INVALID_ARG_VALUE before conversion.
If a supported conversion fails, prefix the native ICU message with
its code, for example U_INVALID_CHAR_FOUND for malformed input. Compare
in byte order and report -1, 0 or 1. Concat preserves order. Allocation
defaults to zero fill. The allocation limit follows the representable count
and the host. Out-of-range sizes fail with ERR_OUT_OF_RANGE. Uninitialized
memory and the host Buffer prototype have no Tsonic value-level contract.

### JavaScript implementation

The Tsonic module owns allocation, comparison, copying, concatenation and
encoding validation. The native file adapts the platform codecs, predicates
and constants. The same encoding names cover all supported operations.
The caller owns every returned byte array.

### Cases

Cover each encoding and alias, malformed hex, base64 and UTF-8, valid and
invalid transcodes, empty concat, a slice offset, ordering by differing bytes and prefixes, allocation and
independence after input mutation.

### Files of buffer

- `contract/cases/buffer/bytes.out`, `contract/cases/buffer/bytes.ts`
- `src/buffer.mjs`, `src/buffer.rules.json`, `src/buffer.ts`
- `src/buffer/encoding.ts`
