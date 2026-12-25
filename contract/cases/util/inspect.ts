import { inspect, FormatOptions } from "node:util";
import { stdout } from "node:process";

function expectCode(run: () => void, prefix: string, label: string): void {
    try {
        run();
    } catch (error) {
        if (error.message.startsWith(prefix)) {
            stdout().write(label + "\n");
            return;
        }
        throw move(error);
    }
    throw new Error("expected error: " + label);
}

export function main(): void {
    const text = inspect("hello");
    if (text !== "'hello'") throw new Error("text");
    stdout().write(text + "\n");

    const quote = inspect("it's");
    if (quote !== "\"it's\"") throw new Error("quote");
    stdout().write(quote + "\n");

    const escaped = inspect("a\nb");
    if (escaped !== "'a\\nb'") throw new Error("escape");
    stdout().write(escaped + "\n");

    const bytes: uint8[] = [0, 10, 255];
    const byteText = inspect(bytes);
    if (byteText !== "Uint8Array(3) [ 0, 10, 255 ]") throw new Error("bytes");
    stdout().write(byteText + "\n");

    const emptyBytes: uint8[] = [];
    const emptyText = inspect(emptyBytes);
    if (emptyText !== "Uint8Array(0) []") throw new Error("empty bytes");
    stdout().write(emptyText + "\n");

    const nums: float64[] = [1.5, 2.0, 3.25];
    const numText = inspect(nums);
    if (numText !== "[ 1.5, 2, 3.25 ]") throw new Error("numbers");
    stdout().write(numText + "\n");

    let shortOptions = new FormatOptions();
    shortOptions.maxStringLength = 3;
    const shortText = inspect("abcdef", shortOptions);
    if (shortText !== "'abc'... 3 more characters") throw new Error("maxStringLength");
    stdout().write(shortText + "\n");

    let arrayOptions = new FormatOptions();
    arrayOptions.maxArrayLength = 2;
    const cutBytes = inspect(bytes, arrayOptions);
    if (cutBytes !== "Uint8Array(3) [ 0, 10, ... 1 more item ]") throw new Error("maxArrayLength");
    stdout().write(cutBytes + "\n");

    let numericOptions = new FormatOptions();
    numericOptions.numericSeparator = true;
    const large: float64[] = [1000.0, 2000.5];
    const separated = inspect(large, numericOptions);
    if (separated !== "[ 1_000, 2_000.5 ]") throw new Error("numericSeparator");
    stdout().write(separated + "\n");

    let colorOptions = new FormatOptions();
    colorOptions.colors = true;
    const colored = inspect("hi", colorOptions);
    if (colored !== "\u001b[32m'hi'\u001b[39m") throw new Error("colors");
    stdout().write("colors\n");

    let bad = new FormatOptions();
    bad.depth = -2;
    expectCode(() => { inspect("x", bad); }, "ERR_OUT_OF_RANGE:", "range");
}
