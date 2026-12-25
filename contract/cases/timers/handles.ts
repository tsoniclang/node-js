import { setTimeout, setImmediate, setInterval, clearInterval, clearTimeout } from "node:timers";
import { setTimeout as delay, setImmediate as turn } from "node:timers/promises";
import { stdout } from "node:process";

export async function main(): Task<void> {
    const timer = setTimeout((): void => { stdout().write("unexpected\n"); }, 100000);
    timer.unref();
    if (timer.hasRef()) throw new Error("unref");
    timer.ref();
    if (!timer.hasRef()) throw new Error("ref");
    timer.refresh();
    clearTimeout(timer);
    timer.close();
    if (!timer.isClosed()) throw new Error("close");
    const repeat = setInterval((): void => { stdout().write("unexpected\n"); }, 100000);
    clearInterval(repeat);
    const next = setImmediate((): void => { stdout().write("immediate\n"); });
    await turn();
    if (!next.isClosed()) throw new Error("immediate");
    const timed = setTimeout((): void => { stdout().write("timer\n"); }, 0);
    await delay(10);
    if (!timed.isClosed()) throw new Error("timeout");
    try { timed.refresh(); } catch (error) { stdout().write("closed\n"); }
}
