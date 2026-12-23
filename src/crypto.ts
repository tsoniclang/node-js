import { hash as nodeHash } from "crypto";
import { randomBytes as nodeRandomBytes } from "crypto";
import { randomUUID as nodeRandomUUID } from "crypto";

export function hash(algorithm: string, data: string): string {
    if (algorithm === "md5") { return nodeHash("md5", data); }
    if (algorithm === "sha1") { return nodeHash("sha1", data); }
    if (algorithm === "sha256") { return nodeHash("sha256", data); }
    if (algorithm === "sha384") { return nodeHash("sha384", data); }
    if (algorithm === "sha512") { return nodeHash("sha512", data); }
    throw new Error("ERR_INVALID_ARG_VALUE: The algorithm must be md5, sha1, sha256, sha384 or sha512");
}

export function hash(algorithm: string, data: Slice<uint8>): string {
    if (algorithm === "md5") { return nodeHash("md5", data); }
    if (algorithm === "sha1") { return nodeHash("sha1", data); }
    if (algorithm === "sha256") { return nodeHash("sha256", data); }
    if (algorithm === "sha384") { return nodeHash("sha384", data); }
    if (algorithm === "sha512") { return nodeHash("sha512", data); }
    throw new Error("ERR_INVALID_ARG_VALUE: The algorithm must be md5, sha1, sha256, sha384 or sha512");
}

export function randomBytes(count: uint32): uint8[] {
    if (count > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: The count must be at most 2147483647");
    }
    return nodeRandomBytes(float64(count));
}

export function randomUUID(): string { return nodeRandomUUID(); }
