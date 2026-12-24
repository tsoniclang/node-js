# node:string_decoder

## node:string_decoder

```ts
export class StringDecoder {
    constructor(encoding: string);
    write(data: Slice<uint8>): string;
    end(): string;
    end(data: Slice<uint8>): string;
}
```

**Behavior and ownership.** `StringDecoder` decodes a byte stream in pieces without splitting a multi-byte character. `encoding` is `"utf8"` only; any other value throws `ERR_INVALID_ARG_VALUE` at construction (Node also accepts `"utf16le"` and `"base64"`; those are listed as omissions below). `write(data)` consumes the borrowed slice for this call only, returns all complete characters as a `string`, and keeps at most the incomplete trailing UTF-8 sequence internally as a native decoder state. Invalid UTF-8 bytes become U+FFFD exactly as Node's decoder does. `end()` flushes the remaining state, replacing an incomplete trailing sequence with U+FFFD, and resets the decoder so it can be reused. `end(data)` first writes `data` and then flushes as `end()`. The decoder is a handle over one private native Node `StringDecoder`; inputs are never retained after the call, no bytes are exposed, and the caller owns every returned string. The handle has no OS resource and needs no `close`; it is released by the language scope like any handle.

**Errors.** Construction with an unsupported encoding throws `ERR_INVALID_ARG_VALUE`. `write` and `end` cannot fail for a valid UTF-8 decoder; invalid byte sequences decode to U+FFFD rather than throwing.

**Omissions.** `"utf16le"` and `"base64"` encodings: the form's encoding rule permits `"utf8"` only (`docs/design.md`, section 4); add them as a separate fixed-list extension if a program needs them, with literals passed to Node. `StringDecoder` as a subclassable class and internal `lastNeed`/`lastTotal`/`lastChar` fields: platform fields are not exposed; the state stays native. Node's `encoding` option as a runtime string from user input: the fixed list is checked in Tsonic before the native call.

**Product files.**
```
src/string_decoder.ts
```

**JavaScript implementation.** None required: `string_decoder` declares a typed `StringDecoder` class with `write` and `end`; the wrapper holds the native instance in a private field and passes slices as bytes. No state is created at import time.

**Tests** (`contract/cases/string_decoder/`): `split-multibyte`, `invalid-sequence-replacement`, `end-flushes-incomplete`, `end-with-data`, `reuse-after-end`, `bad-encoding`.
