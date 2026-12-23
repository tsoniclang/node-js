import { setTimeout as nodeSetTimeout } from "timers/promises";

export function setTimeout(milliseconds: uint32): Task<void> {
    return nodeSetTimeout(milliseconds);
}
