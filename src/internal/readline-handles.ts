import type { ReadableSource, WritableSink } from "../stream/contracts";
import { Editor } from "./readline-platform";
import { Reader, Writer } from "./readline-engine";
import { InterfaceHandle } from "./readline-core";

export { InterfaceHandle } from "./readline-core";

export class ReadLineOptions {
    input: ReadableSource;
    output: WritableSink | null;
    prompt: string | null;
    terminal: boolean | null;
    historySize: uint32 | null;
    removeHistoryDuplicates: boolean | null;
    crlfDelay: uint32 | null;
    tabSize: uint32 | null;

    constructor(input: owned<ReadableSource>) {
        this.input = move(input);
        this.output = null;
        this.prompt = null;
        this.terminal = null;
        this.historySize = null;
        this.removeHistoryDuplicates = null;
        this.crlfDelay = null;
        this.tabSize = null;
    }
}

export function createReadlineHandle(options: owned<ReadLineOptions>): InterfaceHandle {
    const { input, output, prompt, terminal, historySize, removeHistoryDuplicates, crlfDelay, tabSize } = move(options);
    if (crlfDelay !== null && crlfDelay > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: options.crlfDelay must be at most 2147483647 milliseconds");
    }
    if (tabSize !== null && tabSize === 0) {
        throw new Error("ERR_OUT_OF_RANGE: options.tabSize must be at least 1");
    }
    const editor = new Editor(prompt, terminal, historySize, removeHistoryDuplicates, crlfDelay, tabSize);
    let sink: Shared<Writer> | null = null;
    if (output !== null) sink = new Shared<Writer>(new Writer(move(output)));
    return new InterfaceHandle(new Reader(move(input), move(sink), editor));
}
