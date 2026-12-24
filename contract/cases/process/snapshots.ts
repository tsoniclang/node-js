import { stdout, versions, resourceUsage, cpuUsage, memoryUsage, pid, hrtime, platform, cwd, onExit, onSignal } from "node:process";

export function main(): void {
    const cancelled = onExit((code: int32): void => { stdout().write("unexpected"); });
    cancelled.close();
    const kept = onExit((code: int32): void => { stdout().write("exit\n"); });
    if (platform() === "linux") {
        let rejected = false;
        try {
            const sub = onSignal("SIGSTOP", (): void => {});
            sub.close();
        } catch (error) {
            rejected = error.message.startsWith("EINVAL:");
        }
        if (!rejected) throw new Error("expected invalid listener");
    }
    const start = hrtime();
    const usage = cpuUsage();
    const memory = memoryUsage();
    const resources = resourceUsage();
    const delta = cpuUsage(usage);
    if (memory.rss <= 0 || resources.maxRSS <= 0 || delta.user < 0 || delta.system < 0) throw new Error("usage");
    if (pid() <= 0 || platform().isEmpty || cwd().isEmpty || hrtime() < start) throw new Error("platform");
    const snapshot = versions();
    if (!snapshot.has("node")) throw new Error("versions");
    stdout().write("snapshots\n");
}
