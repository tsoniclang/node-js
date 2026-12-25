import { log, dir, count, countReset, group, groupEnd, clear, timeEnd, Console, assert, debug, error, info, time, timeLog, trace, warn } from "node:console";

export async function main(): Task<void> {
    await clear();
    time("running");
    await timeLog("running", "part %s", "one");
    await timeEnd("running");
    await assert(true, "silent");
    await assert(false, "free %s", "a");
    await warn("warn %s", "w");
    await error("error %s", "e");
    await trace("trace %s", "t");
    await info("information %s", "x");
    await debug("debug %s", "y");

    try {
        await timeLog("unscheduled", "part");
        throw new Error("nonexistent timer");
    } catch (error) {
        if (!error.message.startsWith("ERR_INVALID_ARG_VALUE:")) throw move(error);
    }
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
        await timeEnd("running");
        throw new Error("nonexistent label");
    } catch (error) {
        if (!error.message.startsWith("ERR_INVALID_ARG_VALUE:")) throw move(error);
    }
}
