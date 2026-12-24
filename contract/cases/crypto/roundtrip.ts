import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { Buffer } from "node:buffer";
import { stdout } from "node:process";

export function main(): void {
    const key = randomBytes(32);
    const iv = randomBytes(12);
    const plain = Buffer.from("authenticated contract payload");
    const aad = Buffer.from("contract-aad");

    let cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(aad);
    const head = cipher.update(plain);
    const tail = cipher.final();
    const tag = cipher.getAuthTag();
    let encrypted: uint8[][] = [];
    encrypted.add(move(head));
    encrypted.add(move(tail));
    const ciphertext = Buffer.concat(encrypted);
    if (tag.count !== 16 || ciphertext.count !== plain.count) throw new Error("cipher shape");

    let decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(tag);
    const opened = decipher.update(ciphertext);
    const finished = decipher.final();
    let pieces: uint8[][] = [];
    pieces.add(move(opened));
    pieces.add(move(finished));
    const recovered = Buffer.concat(pieces);
    if (!Buffer.equals(recovered, plain)) throw new Error("round trip");
    stdout().write("roundtrip ok\n");

    let badTag = Buffer.from(tag);
    badTag[0] = badTag[0] === 0 ? 1 : 0;
    let bad = createDecipheriv("aes-256-gcm", key, iv);
    bad.setAAD(aad);
    bad.setAuthTag(badTag);
    try {
        const ignoredHeader = bad.update(ciphertext);
        const ignoredTail = bad.final();
        throw new Error("authentication accepted");
    } catch (error) {
        if (error.message === "authentication accepted") throw move(error);
        stdout().write("authentication rejected\n");
    }
}
