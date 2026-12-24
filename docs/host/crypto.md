## node:crypto

Product tree:

    src/crypto.ts        public node:crypto (existing exports plus the surface below)
    docs/host/crypto.md

No native file and no internal file; every call goes to the described bare `"crypto"` module. Only standard defensive operations are offered: hashing, keyed hashing, symmetric authenticated/confidentiality ciphers, signatures/verification, password-based key derivation, random values and key generation. No key extraction, cryptanalysis, offensive capability or unsafe legacy primitive is added. Async functions call Node's callback forms and convert the owned callback to `Task<T>` through the common JavaScript backend design; no native file is assumed to return a `Task` from a `Promise`.

```ts
export class Hash {
    private constructor();
    update(data: string): Hash;
    updateBytes(data: Slice<uint8>): Hash;
    updateText(data: string, encoding: string): Hash;
    digest(): uint8[];
    digestHex(): string;
    digestText(encoding: string): string;
    copy(): Hash;
}

export class Hmac {
    private constructor();
    update(data: string): Hmac;
    updateBytes(data: Slice<uint8>): Hmac;
    updateText(data: string, encoding: string): Hmac;
    digest(): uint8[];
    digestHex(): string;
    digestText(encoding: string): string;
    copy(): Hmac;
}

export class Cipher {
    private constructor();
    update(data: string): uint8[];
    updateBytes(data: Slice<uint8>): uint8[];
    updateText(data: string, inputEncoding: string): uint8[];
    final(): uint8[];
    finalText(outputEncoding: string): string;
    setAAD(data: Slice<uint8>): void;
    setAuthTag(tag: Slice<uint8>): void;
    getAuthTag(): uint8[];
    setAutoPadding(enabled: boolean): Cipher;
    copy(): Cipher;
}

export class Decipher {
    private constructor();
    update(data: string): uint8[];
    updateBytes(data: Slice<uint8>): uint8[];
    updateText(data: string, inputEncoding: string): uint8[];
    final(): uint8[];
    finalText(outputEncoding: string): string;
    setAAD(data: Slice<uint8>): void;
    setAuthTag(tag: Slice<uint8>): void;
    setAutoPadding(enabled: boolean): Decipher;
    copy(): Decipher;
}

export class Sign {
    private constructor();
    update(data: string): Sign;
    updateBytes(data: Slice<uint8>): Sign;
    updateText(data: string, encoding: string): Sign;
    sign(privateKey: string | Slice<uint8>): uint8[];
    signHex(privateKey: string | Slice<uint8>): string;
}

export class Verify {
    private constructor();
    update(data: string): Verify;
    updateBytes(data: Slice<uint8>): Verify;
    updateText(data: string, encoding: string): Verify;
    verify(publicKey: string | Slice<uint8>, signature: Slice<uint8>): boolean;
    verifyHex(publicKey: string | Slice<uint8>, signature: string): boolean;
}

export class ScryptOptions {
    constructor();
    N: uint32 | null;
    r: uint32 | null;
    p: uint32 | null;
    maxmem: uint32 | null;
}

export class KeyPairOptions {
    constructor(modulusLength: uint32);
    modulusLength: uint32;
}

export class KeyPair {
    constructor(publicKey: string, privateKey: string);
    readonly publicKey: string;
    readonly privateKey: string;
}

export function hash(algorithm: string, data: string): string;
export function hash(algorithm: string, data: Slice<uint8>): string;
export function createHash(algorithm: string): Hash;
export function createHmac(algorithm: string, key: Slice<uint8>): Hmac;
export function createCipheriv(algorithm: string, key: Slice<uint8>, iv: uint8[] | null): Cipher;
export function createDecipheriv(algorithm: string, key: Slice<uint8>, iv: uint8[] | null): Decipher;
export function timingSafeEqual(a: Slice<uint8>, b: Slice<uint8>): boolean;
export function randomBytes(count: uint32): uint8[];
export function randomUUID(): string;
export function randomInt(max: uint32): uint32;
export function randomIntRange(min: uint32, max: uint32): uint32;
export function pbkdf2Sync(password: Slice<uint8>, salt: Slice<uint8>, iterations: uint32, keylen: uint32, digest: string): uint8[];
export function pbkdf2(password: owned<uint8[]>, salt: owned<uint8[]>, iterations: uint32, keylen: uint32, digest: string): Task<uint8[]>;
export function scryptSync(password: Slice<uint8>, salt: Slice<uint8>, keylen: uint32, options: ScryptOptions | null): uint8[];
export function scrypt(password: owned<uint8[]>, salt: owned<uint8[]>, keylen: uint32, options: ScryptOptions | null): Task<uint8[]>;
export function createSign(algorithm: string): Sign;
export function createVerify(algorithm: string): Verify;
export function generateKeyPair(type: string, options: KeyPairOptions): Task<KeyPair>;
export function generateKeyPairSync(type: string, options: KeyPairOptions): KeyPair;
```

### Behavior and contract

- Digest algorithms for `hash`, `createHash`, `createHmac`, `createSign` and `createVerify` are the fixed list `md5`, `sha1`, `sha256`, `sha384`, `sha512`; any other text fails with `ERR_INVALID_ARG_VALUE` before Node is called. The same fixed list is used for `pbkdf2`/`pbkdf2Sync` digests; other digest names are omitted rather than passed through. `hash(algorithm, data)` always returns lowercase hex, as in the existing scope. `createHash` returns a privately constructed `Hash`; `createHash(...).update` consumes its bytes before returning; `digest`, `digestHex` and `digestText` finish the hash. Calling `update` or `digest*` on a finished hash fails with `ERR_CRYPTO_HASH_FINALIZED`; `copy()` copies the current state.
- Text encodings accepted by `updateText`, `digestText`, `finalText` and key methods are the fixed list `"utf8"`, `"hex"`, `"base64"`, `"base64url"` and `"latin1"`; any other text fails with `ERR_INVALID_ARG_VALUE`. `digestHex` and `signHex` return lowercase hex.
- `createHmac(algorithm, key)` copies the key (`Slice<uint8>`) during construction. `Hmac` has the same update/digest/copy rules and ends after `digest*`; repeated digest fails with `ERR_CRYPTO_HASH_FINALIZED`.
- Symmetric cipher algorithms are the fixed list `aes-128-cbc`, `aes-192-cbc`, `aes-256-cbc`, `aes-128-gcm`, `aes-192-gcm`, `aes-256-gcm`; any other text fails with `ERR_INVALID_ARG_VALUE`. `key` and `iv` are synchronous `Slice<uint8>` inputs copied by Node during construction; CBC iv is a 16-byte input, GCM iv length is validated by Node, and GCM accepts `iv: null` only where Node allows it. `update*` returns bytes owned by the caller; `final`/`finalText` return the remaining bytes/text. `setAAD`, `setAuthTag` and `setAutoPadding` copy or read synchronously before returning. `setAuthTag` with an invalid tag length fails with `ERR_CRYPTO_INVALID_AUTH_TAG`; GCM authentication failure on `Decipher.final*` fails with Node's authentication code and returns no partial plaintext. `copy()` copies the current state. `Cipher` exposes `getAuthTag` and `setAuthTag` for the encryption side; `Decipher` exposes `setAuthTag` for the decryption side and no `getAuthTag`.
- `timingSafeEqual` requires equal-length inputs; different lengths fail with `ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH`; comparison is Node's constant-time operation.
- `randomBytes` keeps the existing maximum `2147483647`, failing with `ERR_OUT_OF_RANGE` above it; `randomInt(max)` requires `0 < max <= 4294967295` and returns `[0, max)`; `randomIntRange(min, max)` requires `min < max <= 4294967295` and returns `[min, max)`, matching Node's bounds. Invalid bounds fail with `ERR_OUT_OF_RANGE` or `ERR_INVALID_ARG_VALUE` as Node specifies. `randomUUID()` returns a lowercase version-4 UUID. The draft `randomIntBytes` is removed because `randomBytes` already returns random bytes.
- `pbkdf2Sync`/`scryptSync` consume synchronous `Slice<uint8>` inputs and return owned `uint8[]`. The `Task` forms take `owned<uint8[]>` for password and salt because Node keeps the buffers until completion, including when the caller stops waiting. `iterations < 1` or `keylen < 1` fails with `ERR_OUT_OF_RANGE`. `ScryptOptions` fields are all optional (`uint32 | null`, null means Node default); `N` must be a power of two greater than 1, `r` and `p` positive, and `maxmem` greater than `128 * N * r`; invalid combinations fail with `ERR_CRYPTO_INVALID_SCRYPT_PARAMS` or `ERR_OUT_OF_RANGE`. `options: null` uses Node defaults.
- Key generation supports type `"rsa"` only; any other type text fails with `ERR_INVALID_ARG_VALUE` (named omission). `KeyPairOptions` requires `modulusLength` in its constructor. `generateKeyPairSync`/`generateKeyPair` return PEM text in `KeyPair.publicKey`/`privateKey` and never write to disk. Key generation failures preserve Node's codes.
- `Sign`/`Verify` use the fixed digest algorithm list and accept a key as PEM `string` or DER `Slice<uint8>`; `signHex` and `verifyHex` use lowercase hex for the signature text. `verify` returns `false` for a well-formed but incorrect signature; a malformed key or signature fails with the Node code. `Sign.sign`/`Verify.verify` finish the signer/verifier.
- Errors are ordinary `Error` values whose message starts with the Node code. Buffers are never retained after a synchronous call returns; asynchronous tasks own their byte inputs until completion. No `Buffer` or platform handle type appears in a public signature.

### Omissions

- Symmetric algorithms other than the fixed AES CBC/GCM list (including ChaCha20-Poly1305, DES/RC4 legacy ciphers, streams and `createCipher`/`createDecipher`): the wrapper validates a portable fixed list and omits weak legacy APIs; unknown text fails with `ERR_INVALID_ARG_VALUE`.
- Digest algorithms other than the fixed md5/sha1/sha256/sha384/sha512 list (including SHA-3 and BLAKE variants): fixed portable list; unknown text fails with `ERR_INVALID_ARG_VALUE`.
- `createDiffieHellman`, `createECDH`, `getDiffieHellman`, `createPrivateKey`, `createPublicKey`, `createSecretKey`, `KeyObject`, X.509 certificate APIs and `crypto.subtle`/WebCrypto classes: raw key handles, key-agreement surfaces and certificate objects are omitted; the design exposes text/bytes keys, sign/verify, ciphers and generation only.
- `publicEncrypt`/`privateDecrypt`, one-shot `crypto.sign`/`verify` and `crypto.encrypt`/`decrypt` wrappers: padding and encoding option objects are omitted; streaming `Cipher`/`Decipher` and `Sign`/`Verify` cover asymmetric encryption/signature paths that are portable here.
- `generateKeyPair` encoding options and DER key-pair output: the result is PEM text; DER generation would need a byte-key result class and is omitted. Key input to `Sign`/`Verify` still accepts DER bytes.
- Key-pair types other than `"rsa"` (`ec`, `ed25519`, `x25519`, `dsa`, `rsa-pss`): namedCurve/named parameter objects are platform-specific and omitted; other type text fails with `ERR_INVALID_ARG_VALUE`.
- `randomFill*`, `randomBytes`/`randomInt` callback or BigInt forms, `randomIntBytes`, `hkdf`, `getFips`/`setFips`, `getHashes`/`getCiphers` and legacy `crypto.createCredentials`: callbacks/BigInt/platform FIPS lists are outside the typed Task/uint32 form; `hkdf` is omitted as an unused derivation surface this wave.
- `hash` algorithm list expansion beyond the existing scope: existing behavior and error code are preserved.

### Tests

`crypto-hash-existing-algorithms`, `crypto-hash-slice-equal-string`, `crypto-hash-invalid-algorithm`, `crypto-create-hash-update-digest`, `crypto-create-hash-hex-lowercase`, `crypto-create-hash-text-encoding`, `crypto-create-hash-invalid-algorithm`, `crypto-create-hash-finalized-error`, `crypto-hash-copy-independent`, `crypto-hmac-known-vector`, `crypto-hmac-finalized-error`, `crypto-cipher-roundtrip-aes-gcm`, `crypto-cipher-roundtrip-aes-cbc`, `crypto-cipher-invalid-algorithm`, `crypto-cipher-bad-tag-error`, `crypto-decipher-auth-fail`, `crypto-cipher-final-text-encoding`, `crypto-timing-safe-equal`, `crypto-timing-safe-length-error`, `crypto-random-bytes-length`, `crypto-random-bytes-range-error`, `crypto-random-int-range`, `crypto-random-int-invalid`, `crypto-random-uuid-format`, `crypto-pbkdf2-sync`, `crypto-pbkdf2-task`, `crypto-pbkdf2-digest-invalid`, `crypto-scrypt-sync`, `crypto-scrypt-task`, `crypto-scrypt-null-options`, `crypto-scrypt-invalid-params`, `crypto-sign-verify`, `crypto-sign-verify-wrong`, `crypto-sign-verify-bad-key`, `crypto-keypair-generate-sync`, `crypto-keypair-generate-task`, `crypto-keypair-invalid-type`, `crypto-no-import-side-effect`.
