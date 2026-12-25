import { createInterface, ReadLineOptions } from "node:readline";
import { WritableSink, PassThrough } from "node:stream";
import { stdout, onUncaughtException } from "node:process";

class Broken implements WritableSink {
    async write(bytes: owned<uint8[]>): Task<void> { throw new Error("prompt output failed"); }
    async end(): Task<void> {}
    close(): void {}
}

export function main(): void {
    const listener = onUncaughtException((message: string, code: string): void => {
        stdout().write(message + "\n");
    });
    let options = new ReadLineOptions(new PassThrough());
    options.output = new Broken();
    const reader = createInterface(move(options));
    reader.prompt();
    reader.close();
}
