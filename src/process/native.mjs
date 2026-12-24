import { StringDecoder } from "string_decoder";
import { constants as osConstants } from "os";
import { coded } from "../internal/transport.mjs";
export {
    onOutputResize, stderrColumns, stderrIsTTY, stderrRows, stdinIsTTY,
    stdoutColumns, stdoutIsTTY, stdoutRows, writeError, writeOut
} from "../process.mjs";

function unsupported(name) {
    return new Error("ERR_UNSUPPORTED_OPERATION: process." + name + " is not available on this platform");
}

export class ProcessEnvHandle {
}

export class ReadStreamHandle {
    #decoder;

    constructor() {
        this.#decoder = new StringDecoder("utf8");
    }

    stream() {
        return process.stdin;
    }

    decodeWrite(data) {
        return this.#decoder.write(data);
    }

    decodeEnd() {
        return this.#decoder.end();
    }
}

export function stdoutStream() {
    return process.stdout;
}

export function stderrStream() {
    return process.stderr;
}

export function stdinIsRaw() {
    const stream = process.stdin;
    return stream !== null && typeof stream === "object" && stream.isRaw === true;
}

export function setStdinRawMode(enabled) {
    const stream = process.stdin;
    if (stream.isTTY !== true || typeof stream.setRawMode !== "function") {
        throw new Error("ERR_TTY_INIT_FAILED: The input stream is not a TTY");
    }
    try {
        stream.setRawMode(enabled);
    } catch (error) {
        throw coded(error);
    }
}

export function signalSupported(signal) {
    return Object.hasOwn(osConstants.signals, signal);
}

export function onOutputError(isError, listener) {
    const stream = isError ? process.stderr : process.stdout;
    const handler = error => {
        listener(error instanceof Error ? error : new Error(String(error)));
    };
    stream.on("error", handler);
    return () => {
        stream.removeListener("error", handler);
    };
}

export function onOutputDrain(isError, listener) {
    const stream = isError ? process.stderr : process.stdout;
    const handler = () => {
        listener();
    };
    stream.on("drain", handler);
    return () => {
        stream.removeListener("drain", handler);
    };
}

export function onInputError(listener) {
    const stream = process.stdin;
    const handler = error => {
        listener(error instanceof Error ? error : new Error(String(error)));
    };
    stream.on("error", handler);
    return () => {
        stream.removeListener("error", handler);
    };
}

export function processReleaseName() {
    const release = process.release;
    return release !== null && typeof release === "object" && typeof release.name === "string"
        ? release.name
        : "node";
}

export function hrtimeNanoseconds() {
    return process.hrtime.bigint();
}

export function memoryUsageSnapshot() {
    const usage = process.memoryUsage();
    return {
        rss: usage.rss,
        heapTotal: usage.heapTotal,
        heapUsed: usage.heapUsed,
        external: usage.external,
        arrayBuffers: usage.arrayBuffers
    };
}

export function cpuUsageSnapshot() {
    const usage = process.cpuUsage();
    return { user: usage.user, system: usage.system };
}

export function cpuUsageDiffSnapshot(user, system) {
    const usage = process.cpuUsage({ user: Number(user), system: Number(system) });
    return { user: usage.user, system: usage.system };
}

export function threadCpuUsageSnapshot() {
    if (typeof process.threadCpuUsage !== "function") {
        throw unsupported("threadCpuUsage");
    }
    try {
        const usage = process.threadCpuUsage();
        return { user: usage.user, system: usage.system };
    } catch (error) {
        throw coded(error);
    }
}

export function threadCpuUsageDiffSnapshot(user, system) {
    if (typeof process.threadCpuUsage !== "function") {
        throw unsupported("threadCpuUsage");
    }
    try {
        const usage = process.threadCpuUsage({ user: Number(user), system: Number(system) });
        return { user: usage.user, system: usage.system };
    } catch (error) {
        throw coded(error);
    }
}

export function resourceUsageSnapshot() {
    const usage = process.resourceUsage();
    return {
        userCPUTime: usage.userCPUTime,
        systemCPUTime: usage.systemCPUTime,
        maxRSS: usage.maxRSS,
        sharedMemorySize: usage.sharedMemorySize,
        unsharedDataSize: usage.unsharedDataSize,
        unsharedStackSize: usage.unsharedStackSize,
        minorPageFault: usage.minorPageFault,
        majorPageFault: usage.majorPageFault,
        swappedOut: usage.swappedOut,
        fsRead: usage.fsRead,
        fsWrite: usage.fsWrite,
        ipcSent: usage.ipcSent,
        ipcReceived: usage.ipcReceived,
        signalsCount: usage.signalsCount,
        voluntaryContextSwitches: usage.voluntaryContextSwitches,
        involuntaryContextSwitches: usage.involuntaryContextSwitches
    };
}

export function availableMemoryBytes() {
    if (typeof process.availableMemory !== "function") {
        throw unsupported("availableMemory");
    }
    try {
        return process.availableMemory();
    } catch (error) {
        throw coded(error);
    }
}

export function constrainedMemoryBytes() {
    if (typeof process.constrainedMemory !== "function") {
        throw unsupported("constrainedMemory");
    }
    try {
        return process.constrainedMemory();
    } catch (error) {
        throw coded(error);
    }
}

export function versionsSnapshot() {
    const versions = process.versions;
    const entries = [];
    for (const name of Object.keys(versions)) {
        entries.push({ name: name, value: String(versions[name]) });
    }
    return entries;
}

export function readExitCode() {
    const value = process.exitCode;
    return typeof value === "number" ? value : null;
}

export function writeExitCode(value) {
    try {
        process.exitCode = value === null ? undefined : value;
    } catch (error) {
        throw coded(error);
    }
}

export function readTitle() {
    return typeof process.title === "string" ? process.title : "";
}

export function writeTitle(title) {
    try {
        process.title = title;
    } catch (error) {
        throw coded(error);
    }
}

export function readUmask() {
    try {
        return process.umask();
    } catch (error) {
        throw coded(error);
    }
}

export function writeUmask(mask) {
    try {
        return process.umask(mask);
    } catch (error) {
        throw coded(error);
    }
}

export function killProcess(pid, signal) {
    try {
        return process.kill(pid, signal) === true;
    } catch (error) {
        throw coded(error);
    }
}

function credentialFunction(kind) {
    if (kind === 0) return [process.getuid, process.setuid, "getuid", "setuid"];
    if (kind === 1) return [process.geteuid, process.seteuid, "geteuid", "seteuid"];
    if (kind === 2) return [process.getgid, process.setgid, "getgid", "setgid"];
    return [process.getegid, process.setegid, "getegid", "setegid"];
}

export function getUserId(kind) {
    const [read, , readName] = credentialFunction(kind);
    if (typeof read !== "function") {
        throw unsupported(readName);
    }
    try {
        return read.call(process);
    } catch (error) {
        throw coded(error);
    }
}

export function setUserId(kind, isName, id, name) {
    const [, write, , writeName] = credentialFunction(kind);
    if (typeof write !== "function") {
        throw unsupported(writeName);
    }
    try {
        write.call(process, isName ? name : id);
    } catch (error) {
        throw coded(error);
    }
}

export function getGroupIds() {
    if (typeof process.getgroups !== "function") {
        throw unsupported("getgroups");
    }
    try {
        return Array.from(process.getgroups());
    } catch (error) {
        throw coded(error);
    }
}

export function setGroupIds(ids) {
    if (typeof process.setgroups !== "function") {
        throw unsupported("setgroups");
    }
    try {
        process.setgroups(Array.from(ids));
    } catch (error) {
        throw coded(error);
    }
}

export function setGroupNames(names) {
    if (typeof process.setgroups !== "function") {
        throw unsupported("setgroups");
    }
    try {
        process.setgroups(Array.from(names));
    } catch (error) {
        throw coded(error);
    }
}

export function initGroups(isUserName, userName, userId, isGroupName, groupName, groupId) {
    if (typeof process.initgroups !== "function") {
        throw unsupported("initgroups");
    }
    const user = isUserName ? userName : userId;
    const group = isGroupName ? groupName : groupId;
    try {
        process.initgroups(user, group);
    } catch (error) {
        throw coded(error);
    }
}

function output(error) { return error ? process.stderr : process.stdout; }

export function colorDepth(error) {
    return output(error).getColorDepth();
}

export function hasColors(error, count) {
    return output(error).hasColors(count ?? undefined);
}

export function clearLine(error, direction) {
    return output(error).clearLine(direction);
}

export function clearScreenDown(error) {
    return output(error).clearScreenDown();
}

export function cursorTo(error, x, y) {
    return output(error).cursorTo(x, y ?? undefined);
}

export function moveCursor(error, dx, dy) {
    return output(error).moveCursor(dx, dy);
}
