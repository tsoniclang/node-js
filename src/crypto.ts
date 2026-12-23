import { createHash as nodeCreateHash } from "crypto";
import { hash as nodeHash } from "crypto";
import { randomBytes as nodeRandomBytes } from "crypto";
import { randomUUID as nodeRandomUUID } from "crypto";
import type { Hash as NodeHash } from "crypto";

export class Hash {
    private readonly native: NodeHash;

    constructor(native: NodeHash) { this.native = native; }

    digest(): uint8[] { return this.native.digest(); }

    digest(encoding: string): string {
        if (encoding === "hex" || encoding === "base64") {
            return this.native.digest(encoding);
        }
        throw new Error("ERR_INVALID_ARG_VALUE: The encoding must be hex or base64");
    }

    update(data: string): void { this.native.update(data); }

    update(data: Slice<uint8>): void { this.native.update(data); }
}

export function createHash(algorithm: string): Hash { return new Hash(nodeCreateHash(algorithm)); }

export function hash(algorithm: string, data: string): string { return nodeHash(algorithm, data); }

export function randomBytes(count: uint32): uint8[] { return nodeRandomBytes(float64(count)); }

export function randomUUID(): string { return nodeRandomUUID(); }
