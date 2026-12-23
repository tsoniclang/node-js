import { setTimeout as nodeSetTimeout } from "timers/promises";

export async function setTimeout(milliseconds: uint32): Task<void> {
    if (milliseconds > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: The time must be at most 2147483647 milliseconds");
    }
    await nodeSetTimeout(float64(milliseconds));
}
