import { setTimeout, setInterval, schedulerWait, TimerOptions } from "node:timers/promises";
import { stdout } from "node:process";

function cancel(): void {
    const wait = setTimeout(100000);
}

export async function main(): Task<void> {
    cancel();
    let options = new TimerOptions();
    options.ref = true;
    let count: uint32 = 0;
    for await (const tick of setInterval(2, options)) {
        if (tick !== count) throw new Error("tick");
        count += 1;
        if (count === 3) break;
    }
    if (count !== 3) throw new Error("interval");
    const pending = setTimeout(2147483648);
    try { await move(pending); } catch (error) { stdout().write("range\n"); }
    await schedulerWait(1);
    stdout().write("done\n");
}
