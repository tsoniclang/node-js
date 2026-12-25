import { Readable } from "node:stream";
import { stdout } from "node:process";

async function* source(): AsyncSequence<uint8[]> {
    try {
        const data: uint8[] = [1];
        yield move(data);
        stdout().write("pulled too soon\n");
    } finally { stdout().write("closed\n"); }
}

export async function main(): Task<void> {
    const reader = Readable.from(source());
    for await (const chunk of reader.values()) {
        stdout().write("first\n");
        break;
    }
    if (!reader.isClosed()) throw new Error("still open");
}
