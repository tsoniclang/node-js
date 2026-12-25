import { log, dir, count, countReset, group, groupEnd, clear, timeEnd, Console } from "node:console";

export async function main(): Task<void> {
    await clear();
    await log("head %s", "a");
    await group("block");
    await count("x");
    const single = new Console(null);
    await single.count("x");
    await count("x");
    countReset("x");
    await dir("text");
    await groupEnd();
    await count("x");
    try {
        await timeEnd("missing");
        throw new Error("nonexistent label");
    } catch (error) {
        if (!error.message.startsWith("ERR_INVALID_ARG_VALUE:")) throw move(error);
    }
}
