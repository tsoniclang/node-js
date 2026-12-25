import { timingSafeEqual as nodeTimingSafeEqual } from "crypto";
import { getCiphers as nodeGetCiphers } from "crypto";
import { getHashes as nodeGetHashes } from "crypto";
import { randomInt as nodeRandomInt } from "crypto";
import { normalizeEncoding } from "./internal/encoding";
import { KeyInput } from "./internal/crypto-handles";
import { hash as nodeHash } from "crypto";
import { randomBytes as nodeRandomBytes } from "crypto";
import { randomUUID as nodeRandomUUID } from "crypto";
import type {
    HashHandle,
    HmacHandle,
    CipherHandle,
    DecipherHandle,
    SignHandle,
    VerifyHandle,
    KeyObjectHandle
} from "./internal/crypto-handles";

type KeyPairRecord = {
    publicKey: string,
    privateKey: string
};

declare function createHashNative(algorithm: string): HashHandle;
declare function hashUpdateNative(handle: HashHandle, data: Slice<uint8>): void;
declare function hashUpdateTextNative(handle: HashHandle, data: string, encoding: string): void;
declare function hashDigestNative(handle: HashHandle): uint8[];
declare function hashDigestTextNative(handle: HashHandle, encoding: string): string;
declare function hashCopyNative(handle: HashHandle): HashHandle;

declare function createHmacNative(algorithm: string, key: Slice<uint8>): HmacHandle;
declare function hmacUpdateNative(handle: HmacHandle, data: Slice<uint8>): void;
declare function hmacUpdateTextNative(handle: HmacHandle, data: string, encoding: string): void;
declare function hmacDigestNative(handle: HmacHandle): uint8[];
declare function hmacDigestTextNative(handle: HmacHandle, encoding: string): string;

declare function createCipherNative(algorithm: string, key: Slice<uint8>, iv: uint8[] | null): CipherHandle;
declare function cipherUpdateDataNative(handle: CipherHandle, data: Slice<uint8>): uint8[];
declare function cipherUpdateTextNative(handle: CipherHandle, data: string): uint8[];
declare function cipherUpdateTextEncodingNative(handle: CipherHandle, data: string, encoding: string): uint8[];
declare function cipherFinalNative(handle: CipherHandle): uint8[];
declare function cipherFinalTextNative(handle: CipherHandle, encoding: string): string;
declare function cipherSetAADNative(handle: CipherHandle, data: Slice<uint8>): void;
declare function cipherGetAuthTagNative(handle: CipherHandle): uint8[];
declare function cipherSetAutoPaddingNative(handle: CipherHandle, enabled: boolean): void;

declare function createDecipherNative(algorithm: string, key: Slice<uint8>, iv: uint8[] | null): DecipherHandle;
declare function decipherUpdateDataNative(handle: DecipherHandle, data: Slice<uint8>): uint8[];
declare function decipherUpdateTextNative(handle: DecipherHandle, data: string): uint8[];
declare function decipherUpdateTextEncodingNative(handle: DecipherHandle, data: string, encoding: string): uint8[];
declare function decipherFinalNative(handle: DecipherHandle): uint8[];
declare function decipherFinalTextNative(handle: DecipherHandle, encoding: string): string;
declare function decipherSetAADNative(handle: DecipherHandle, data: Slice<uint8>): void;
declare function decipherSetAuthTagNative(handle: DecipherHandle, tag: Slice<uint8>): void;
declare function decipherSetAutoPaddingNative(handle: DecipherHandle, enabled: boolean): void;

declare function createSignNative(algorithm: string): SignHandle;
declare function signUpdateDataNative(handle: SignHandle, data: Slice<uint8>): void;
declare function signUpdateTextNative(handle: SignHandle, data: string, encoding: string): void;
declare function signBytesNative(handle: SignHandle, privateKey: string | uint8[]): uint8[];
declare function signTextNative(handle: SignHandle, privateKey: string | uint8[], encoding: string): string;

declare function createVerifyNative(algorithm: string): VerifyHandle;
declare function verifyUpdateDataNative(handle: VerifyHandle, data: Slice<uint8>): void;
declare function verifyUpdateTextNative(handle: VerifyHandle, data: string, encoding: string): void;
declare function verifyBytesNative(handle: VerifyHandle, publicKey: string | uint8[], signature: Slice<uint8>): boolean;
declare function verifyTextNative(handle: VerifyHandle, publicKey: string | uint8[], signature: string, encoding: string): boolean;

declare function createPrivateKeyNative(pem: string): KeyObjectHandle;
declare function createPublicKeyPemNative(pem: string): KeyObjectHandle;
declare function createPublicKeyFromKeyNative(key: KeyObjectHandle): KeyObjectHandle;
declare function createSecretKeyNative(bytes: Slice<uint8>): KeyObjectHandle;
declare function diffieHellmanNative(privateKey: KeyObjectHandle, publicKey: KeyObjectHandle): uint8[];
declare function keyObjectTypeNative(handle: KeyObjectHandle): string;
declare function keyObjectAsymmetricTypeNative(handle: KeyObjectHandle): string | null;
declare function keyObjectSymmetricKeySizeNative(handle: KeyObjectHandle): uint32 | null;
declare function signDataKeyNative(algorithm: string | null, data: Slice<uint8>, key: KeyObjectHandle): uint8[];
declare function verifyDataKeyNative(algorithm: string | null, data: Slice<uint8>, key: KeyObjectHandle, signature: Slice<uint8>): boolean;

declare function generateKeyPairNative(type: string, modulusLength: uint32 | null, namedCurve: string | null): Task<KeyPairRecord>;
declare function generateKeyPairSyncNative(type: string, modulusLength: uint32 | null, namedCurve: string | null): KeyPairRecord;

declare function pbkdf2SyncNative(password: Slice<uint8>, salt: Slice<uint8>, iterations: uint32, keylen: uint32, digest: string): uint8[];
declare function pbkdf2Native(password: owned<uint8[]>, salt: owned<uint8[]>, iterations: uint32, keylen: uint32, digest: string): Task<uint8[]>;
declare function scryptSyncNative(password: Slice<uint8>, salt: Slice<uint8>, keylen: uint32, n: uint32 | null, r: uint32 | null, p: uint32 | null, maxmem: uint32 | null): uint8[];
declare function scryptNative(password: owned<uint8[]>, salt: owned<uint8[]>, keylen: uint32, n: uint32 | null, r: uint32 | null, p: uint32 | null, maxmem: uint32 | null): Task<uint8[]>;
declare function hkdfSyncNative(digest: string, key: Slice<uint8>, salt: Slice<uint8>, info: Slice<uint8>, length: uint32): uint8[];
declare function hkdfNative(digest: string, key: owned<uint8[]>, salt: owned<uint8[]>, info: owned<uint8[]>, length: uint32): Task<uint8[]>;

declare function randomFillSyncNative(buffer: mut<Slice<uint8>>): void;
declare function randomFillNative(buffer: owned<uint8[]>): Task<uint8[]>;

export class Hash {
    private readonly handle: HashHandle;

    constructor(handle: owned<HashHandle>) {
        this.handle = move(handle);
    }

    update(this: mut<Hash>, data: string): Hash {
        hashUpdateTextNative(this.handle, data, "utf8");
        return new Hash(this.handle);
    }
    update(this: mut<Hash>, data: Slice<uint8>): Hash {
        hashUpdateNative(this.handle, data);
        return new Hash(this.handle);
    }
    update(this: mut<Hash>, data: string, encoding: string): Hash {
        hashUpdateTextNative(this.handle, data, normalizeEncoding(encoding));
        return new Hash(this.handle);
    }
    digest(this: mut<Hash>): uint8[] { return hashDigestNative(this.handle); }
    digest(this: mut<Hash>, encoding: string): string {
        return hashDigestTextNative(this.handle, normalizeEncoding(encoding));
    }
    copy(): Hash { return new Hash(hashCopyNative(this.handle)); }
}

export class Hmac {
    private readonly handle: HmacHandle;

    constructor(handle: owned<HmacHandle>) {
        this.handle = move(handle);
    }

    update(this: mut<Hmac>, data: string): Hmac {
        hmacUpdateTextNative(this.handle, data, "utf8");
        return new Hmac(this.handle);
    }
    update(this: mut<Hmac>, data: Slice<uint8>): Hmac {
        hmacUpdateNative(this.handle, data);
        return new Hmac(this.handle);
    }
    update(this: mut<Hmac>, data: string, encoding: string): Hmac {
        hmacUpdateTextNative(this.handle, data, normalizeEncoding(encoding));
        return new Hmac(this.handle);
    }
    digest(this: mut<Hmac>): uint8[] { return hmacDigestNative(this.handle); }
    digest(this: mut<Hmac>, encoding: string): string {
        return hmacDigestTextNative(this.handle, normalizeEncoding(encoding));
    }
}

export class Cipher {
    private readonly handle: CipherHandle;

    constructor(handle: owned<CipherHandle>) {
        this.handle = move(handle);
    }

    update(this: mut<Cipher>, data: string): uint8[] {
        return cipherUpdateTextNative(this.handle, data);
    }
    update(this: mut<Cipher>, data: Slice<uint8>): uint8[] {
        return cipherUpdateDataNative(this.handle, data);
    }
    update(this: mut<Cipher>, data: string, inputEncoding: string): uint8[] {
        return cipherUpdateTextEncodingNative(this.handle, data, normalizeEncoding(inputEncoding));
    }
    final(this: mut<Cipher>): uint8[] { return cipherFinalNative(this.handle); }
    final(this: mut<Cipher>, outputEncoding: string): string {
        return cipherFinalTextNative(this.handle, normalizeEncoding(outputEncoding));
    }
    setAAD(this: mut<Cipher>, data: Slice<uint8>): void { cipherSetAADNative(this.handle, data); }
    getAuthTag(this: mut<Cipher>): uint8[] { return cipherGetAuthTagNative(this.handle); }
    setAutoPadding(this: mut<Cipher>, enabled: boolean): Cipher {
        cipherSetAutoPaddingNative(this.handle, enabled);
        return new Cipher(this.handle);
    }
}

export class Decipher {
    private readonly handle: DecipherHandle;

    constructor(handle: owned<DecipherHandle>) {
        this.handle = move(handle);
    }

    update(this: mut<Decipher>, data: string): uint8[] {
        return decipherUpdateTextNative(this.handle, data);
    }
    update(this: mut<Decipher>, data: Slice<uint8>): uint8[] {
        return decipherUpdateDataNative(this.handle, data);
    }
    update(this: mut<Decipher>, data: string, inputEncoding: string): uint8[] {
        return decipherUpdateTextEncodingNative(this.handle, data, normalizeEncoding(inputEncoding));
    }
    final(this: mut<Decipher>): uint8[] { return decipherFinalNative(this.handle); }
    final(this: mut<Decipher>, outputEncoding: string): string {
        return decipherFinalTextNative(this.handle, normalizeEncoding(outputEncoding));
    }
    setAAD(this: mut<Decipher>, data: Slice<uint8>): void { decipherSetAADNative(this.handle, data); }
    setAuthTag(this: mut<Decipher>, tag: Slice<uint8>): void { decipherSetAuthTagNative(this.handle, tag); }
    setAutoPadding(this: mut<Decipher>, enabled: boolean): Decipher {
        decipherSetAutoPaddingNative(this.handle, enabled);
        return new Decipher(this.handle);
    }
}

export class Sign {
    private readonly handle: SignHandle;

    constructor(handle: owned<SignHandle>) {
        this.handle = move(handle);
    }

    update(this: mut<Sign>, data: string): Sign {
        signUpdateTextNative(this.handle, data, "utf8");
        return new Sign(this.handle);
    }
    update(this: mut<Sign>, data: Slice<uint8>): Sign {
        signUpdateDataNative(this.handle, data);
        return new Sign(this.handle);
    }
    update(this: mut<Sign>, data: string, encoding: string): Sign {
        signUpdateTextNative(this.handle, data, normalizeEncoding(encoding));
        return new Sign(this.handle);
    }
    sign(this: mut<Sign>, privateKey: string | uint8[]): uint8[] {
        return signBytesNative(this.handle, privateKey);
    }
    sign(this: mut<Sign>, privateKey: string | uint8[], encoding: string): string {
        return signTextNative(this.handle, privateKey, normalizeEncoding(encoding));
    }
}

export class Verify {
    private readonly handle: VerifyHandle;

    constructor(handle: owned<VerifyHandle>) {
        this.handle = move(handle);
    }

    update(this: mut<Verify>, data: string): Verify {
        verifyUpdateTextNative(this.handle, data, "utf8");
        return new Verify(this.handle);
    }
    update(this: mut<Verify>, data: Slice<uint8>): Verify {
        verifyUpdateDataNative(this.handle, data);
        return new Verify(this.handle);
    }
    update(this: mut<Verify>, data: string, encoding: string): Verify {
        verifyUpdateTextNative(this.handle, data, normalizeEncoding(encoding));
        return new Verify(this.handle);
    }
    verify(this: mut<Verify>, publicKey: string | uint8[], signature: Slice<uint8>): boolean {
        return verifyBytesNative(this.handle, publicKey, signature);
    }
    verify(this: mut<Verify>, publicKey: string | uint8[], signature: string, encoding: string): boolean {
        return verifyTextNative(this.handle, publicKey, signature, normalizeEncoding(encoding));
    }
}

export class ScryptOptions {
    N: uint32 | null;
    r: uint32 | null;
    p: uint32 | null;
    maxmem: uint32 | null;

    constructor() {
        this.N = null;
        this.r = null;
        this.p = null;
        this.maxmem = null;
    }
}

export class KeyPairOptions {
    namedCurve: string | null;
    modulusLength: uint32 | null;

    constructor() {
        this.namedCurve = null;
        this.modulusLength = null;
    }

    constructor(modulusLength: uint32) {
        this.namedCurve = null;
        this.modulusLength = modulusLength;
    }
}

export class KeyPair {
    readonly publicKey: string;
    readonly privateKey: string;

    constructor(publicKey: string, privateKey: string) {
        this.publicKey = publicKey;
        this.privateKey = privateKey;
    }
}

export class KeyObject {
    readonly type: string;
    readonly asymmetricKeyType: string | null;
    readonly symmetricKeySize: uint32 | null;
    private readonly handle: KeyObjectHandle;

    constructor(handle: owned<KeyObjectHandle>) {
        this.type = keyObjectTypeNative(handle);
        this.asymmetricKeyType = keyObjectAsymmetricTypeNative(handle);
        this.symmetricKeySize = keyObjectSymmetricKeySizeNative(handle);
        this.handle = move(handle);
    }

    supply(target: mut<KeyInput>): void { target.value = this.handle; }
}

function nativeKey(key: KeyObject): KeyObjectHandle {
    let target = new KeyInput();
    key.supply(target);
    const value = target.value;
    if (value === null) throw new Error("ERR_CRYPTO_INVALID_KEY_OBJECT_TYPE: Missing key");
    return value;
}

export function hash(algorithm: string, data: string): string {
    return nodeHash(requireAlgorithm(algorithm), data);
}

export function hash(algorithm: string, data: Slice<uint8>): string {
    return nodeHash(requireAlgorithm(algorithm), data);
}

export function createHash(algorithm: string): Hash {
    return new Hash(createHashNative(requireAlgorithm(algorithm)));
}

export function createHmac(algorithm: string, key: Slice<uint8>): Hmac {
    return new Hmac(createHmacNative(requireAlgorithm(algorithm), key));
}

export function createCipheriv(algorithm: string, key: Slice<uint8>, iv: uint8[] | null): Cipher {
    return new Cipher(createCipherNative(algorithm, key, iv));
}

export function createDecipheriv(algorithm: string, key: Slice<uint8>, iv: uint8[] | null): Decipher {
    return new Decipher(createDecipherNative(algorithm, key, iv));
}

export function timingSafeEqual(a: Slice<uint8>, b: Slice<uint8>): boolean {
    return nodeTimingSafeEqual(a, b);
}

export function randomBytes(count: uint32): uint8[] {
    if (count > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: The count must be at most 2147483647");
    }
    return nodeRandomBytes(float64(count));
}

export function randomUUID(): string { return nodeRandomUUID(); }

export function randomInt(max: uint32): uint32 {
    return uint32(nodeRandomInt(float64(max)));
}

export function randomInt(min: uint32, max: uint32): uint32 {
    return uint32(nodeRandomInt(float64(min), float64(max)));
}

export function pbkdf2Sync(password: Slice<uint8>, salt: Slice<uint8>, iterations: uint32, keylen: uint32, digest: string): uint8[] {
    checkKeyLength(keylen);
    return pbkdf2SyncNative(password, salt, iterations, keylen, requireAlgorithm(digest));
}

export async function pbkdf2(password: owned<uint8[]>, salt: owned<uint8[]>, iterations: uint32, keylen: uint32, digest: string): Task<uint8[]> {
    checkKeyLength(keylen);
    const algorithm = requireAlgorithm(digest);
    const result = await pbkdf2Native(move(password), move(salt), iterations, keylen, algorithm);
    return move(result);
}

export function scryptSync(password: Slice<uint8>, salt: Slice<uint8>, keylen: uint32): uint8[] {
    checkKeyLength(keylen);
    return scryptSyncNative(password, salt, keylen, null, null, null, null);
}

export function scryptSync(password: Slice<uint8>, salt: Slice<uint8>, keylen: uint32, options: ScryptOptions): uint8[] {
    checkKeyLength(keylen);
    return scryptSyncNative(password, salt, keylen, options.N, options.r, options.p, options.maxmem);
}

export function scrypt(password: owned<uint8[]>, salt: owned<uint8[]>, keylen: uint32): Task<uint8[]> {
    return scryptTask(move(password), move(salt), keylen, null, null, null, null);
}

export function scrypt(password: owned<uint8[]>, salt: owned<uint8[]>, keylen: uint32, options: ScryptOptions): Task<uint8[]> {
    return scryptTask(move(password), move(salt), keylen, options.N, options.r, options.p, options.maxmem);
}

async function scryptTask(password: owned<uint8[]>, salt: owned<uint8[]>, keylen: uint32, n: uint32 | null, r: uint32 | null, p: uint32 | null, maxmem: uint32 | null): Task<uint8[]> {
    checkKeyLength(keylen);
    const result = await scryptNative(move(password), move(salt), keylen, n, r, p, maxmem);
    return move(result);
}

export function createSign(algorithm: string): Sign {
    return new Sign(createSignNative(requireAlgorithm(algorithm)));
}

export function createVerify(algorithm: string): Verify {
    return new Verify(createVerifyNative(requireAlgorithm(algorithm)));
}

export async function generateKeyPair(type: string, options: KeyPairOptions): Task<KeyPair> {
    const keyType = requireKeyPairType(type);
    const pair = await generateKeyPairNative(keyType, options.modulusLength, options.namedCurve);
    return new KeyPair(pair.publicKey, pair.privateKey);
}

export function generateKeyPairSync(type: string, options: KeyPairOptions): KeyPair {
    const keyType = requireKeyPairType(type);
    const pair = generateKeyPairSyncNative(keyType, options.modulusLength, options.namedCurve);
    return new KeyPair(pair.publicKey, pair.privateKey);
}

export function createPrivateKey(pem: string): KeyObject {
    return new KeyObject(createPrivateKeyNative(pem));
}

export function createPublicKey(pem: string): KeyObject {
    return new KeyObject(createPublicKeyPemNative(pem));
}

export function createPublicKey(key: KeyObject): KeyObject {
    return new KeyObject(createPublicKeyFromKeyNative(nativeKey(key)));
}

export function createSecretKey(bytes: Slice<uint8>): KeyObject {
    return new KeyObject(createSecretKeyNative(bytes));
}

export function diffieHellman(privateKey: KeyObject, publicKey: KeyObject): uint8[] {
    return diffieHellmanNative(nativeKey(privateKey), nativeKey(publicKey));
}

export function hkdfSync(digest: string, key: Slice<uint8>, salt: Slice<uint8>, info: Slice<uint8>, length: uint32): uint8[] {
    checkKeyLength(length);
    return hkdfSyncNative(requireAlgorithm(digest), key, salt, info, length);
}

export async function hkdf(digest: string, key: owned<uint8[]>, salt: owned<uint8[]>, info: owned<uint8[]>, length: uint32): Task<uint8[]> {
    checkKeyLength(length);
    const algorithm = requireAlgorithm(digest);
    const result = await hkdfNative(algorithm, move(key), move(salt), move(info), length);
    return move(result);
}

export function sign(algorithm: string | null, data: Slice<uint8>, key: KeyObject): uint8[] {
    return signDataKeyNative(algorithm, data, nativeKey(key));
}

export function verify(algorithm: string | null, data: Slice<uint8>, key: KeyObject, signature: Slice<uint8>): boolean {
    return verifyDataKeyNative(algorithm, data, nativeKey(key), signature);
}

export function randomFillSync(buffer: mut<Slice<uint8>>): void {
    checkBufferLength(buffer.count);
    randomFillSyncNative(buffer);
}

export function randomFill(buffer: owned<uint8[]>): Task<uint8[]> {
    return randomFillTask(move(buffer));
}

async function randomFillTask(buffer: owned<uint8[]>): Task<uint8[]> {
    checkBufferLength(buffer.count);
    const result = await randomFillNative(move(buffer));
    return move(result);
}

export function getHashes(): string[] { return nodeGetHashes(); }

export function getCiphers(): string[] { return nodeGetCiphers(); }

function requireAlgorithm(algorithm: string): string {
    if (algorithm === "md5") return "md5";
    if (algorithm === "sha1") return "sha1";
    if (algorithm === "sha256") return "sha256";
    if (algorithm === "sha384") return "sha384";
    if (algorithm === "sha512") return "sha512";
    if (algorithm === "sha3-224") return "sha3-224";
    if (algorithm === "sha3-256") return "sha3-256";
    if (algorithm === "sha3-384") return "sha3-384";
    if (algorithm === "sha3-512") return "sha3-512";
    throw new Error("ERR_INVALID_ARG_VALUE: The algorithm must be md5, sha1, sha256, sha384, sha512, sha3-224, sha3-256, sha3-384 or sha3-512");
}

function requireKeyPairType(type: string): string {
    if (type === "rsa" || type === "ec" || type === "ed25519" || type === "x25519") return type;
    throw new Error("ERR_INVALID_ARG_VALUE: The key type must be rsa, ec, ed25519 or x25519");
}

function checkBufferLength(length: uint32): void {
    if (length > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: The buffer length must be at most 2147483647");
    }
}

function checkKeyLength(length: uint32): void {
    if (length > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: The key length must be at most 2147483647");
    }
}
