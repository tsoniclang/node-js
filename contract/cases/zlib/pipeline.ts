import { createGzip, createGunzip } from "node:zlib";
import { pipeline, Readable, StreamStage, WritableSink } from "node:stream";
import { stdout } from "node:process";

class Sink implements WritableSink {
    private readonly received: Atomic<uint32>;
    constructor() { this.received = new Atomic<uint32>(0); }
    async write(data: owned<uint8[]>): Task<void> {
        for (const byte of data) {
            const count = this.received.load();
            if (uint32(byte) !== 65 + count) throw new Error("wrong data");
            this.received.store(count + 1);
        }
    }
    async end(): Task<void> {
        if (this.received.load() !== 3) throw new Error("wrong length");
        stdout().write("received\n");
    }
    close(): void { stdout().write("closed\n"); }
}

export async function main(): Task<void> {
    const stages: StreamStage[] = [createGzip(), createGunzip()];
    await pipeline(Readable.from("ABC"), move(stages), new Sink());
}
