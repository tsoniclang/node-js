import { coded } from "./internal/transport.mjs";

function dimension(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

function messageOf(value) {
    if (value instanceof Error) {
        return value.message;
    }
    if (typeof value === "string") {
        return value;
    }
    if (value !== null && typeof value === "object" && typeof value.message === "string") {
        return value.message;
    }
    return String(value);
}

export function readEnvironment(name) {
    return Object.hasOwn(process.env, name) ? process.env[name] : null;
}

export function writeOut(text) {
    try {
        process.stdout.write(text);
    } catch (error) {
        throw coded(error);
    }
}

export function writeError(text) {
    try {
        process.stderr.write(text);
    } catch (error) {
        throw coded(error);
    }
}

export function environmentNames() {
    return Object.keys(process.env);
}

export function setEnvironment(name, value) {
    try {
        process.env[name] = value;
    } catch (error) {
        throw coded(error);
    }
}

export function removeEnvironment(name) {
    try {
        delete process.env[name];
    } catch (error) {
        throw coded(error);
    }
}

export function onExitNative(listener) {
    const handler = code => {
        listener(typeof code === "number" ? code : 0);
    };
    process.on("exit", handler);
    return () => {
        process.removeListener("exit", handler);
    };
}

export function onBeforeExitNative(listener) {
    const handler = code => {
        listener(typeof code === "number" ? code : 0);
    };
    process.on("beforeExit", handler);
    return () => {
        process.removeListener("beforeExit", handler);
    };
}

export function onUncaughtNative(listener) {
    const handler = (error, origin) => {
        const message = messageOf(error);
        const code = error !== null && typeof error === "object" && typeof error.code === "string"
            ? error.code
            : "";
        listener(message, code);
    };
    process.on("uncaughtException", handler);
    return () => {
        process.removeListener("uncaughtException", handler);
    };
}

export function onUnhandledNative(listener) {
    const handler = reason => {
        listener(messageOf(reason));
    };
    process.on("unhandledRejection", handler);
    return () => {
        process.removeListener("unhandledRejection", handler);
    };
}

export function onSignalNative(signal, listener) {
    const handler = () => {
        listener();
    };
    try {
        process.on(signal, handler);
    } catch (error) {
        throw coded(error);
    }
    return () => {
        process.removeListener(signal, handler);
    };
}

export function stdoutIsTTY() {
    const stream = process.stdout;
    return stream !== null && typeof stream === "object" && stream.isTTY === true;
}

export function stderrIsTTY() {
    const stream = process.stderr;
    return stream !== null && typeof stream === "object" && stream.isTTY === true;
}

export function stdoutColumns() {
    const stream = process.stdout;
    return stream !== null && typeof stream === "object" && stream.isTTY === true
        ? dimension(stream.columns)
        : null;
}

export function stdoutRows() {
    const stream = process.stdout;
    return stream !== null && typeof stream === "object" && stream.isTTY === true
        ? dimension(stream.rows)
        : null;
}

export function stderrColumns() {
    const stream = process.stderr;
    return stream !== null && typeof stream === "object" && stream.isTTY === true
        ? dimension(stream.columns)
        : null;
}

export function stderrRows() {
    const stream = process.stderr;
    return stream !== null && typeof stream === "object" && stream.isTTY === true
        ? dimension(stream.rows)
        : null;
}

export function stdinIsTTY() {
    const stream = process.stdin;
    return stream !== null && typeof stream === "object" && stream.isTTY === true;
}

export function onOutputResize(isError, listener) {
    const stream = isError ? process.stderr : process.stdout;
    const handler = () => {
        listener();
    };
    stream.on("resize", handler);
    return () => {
        stream.removeListener("resize", handler);
    };
}

export function emitWarningNative(warning, isError, type, code, detail) {
    try {
        const value = isError ? new Error(warning) : warning;
        const options = {};
        let hasOptions = false;
        if (type !== null) {
            options.type = type;
            hasOptions = true;
        }
        if (code !== null) {
            options.code = code;
            hasOptions = true;
        }
        if (detail !== null) {
            options.detail = detail;
            hasOptions = true;
        }
        if (hasOptions) {
            process.emitWarning(value, options);
        } else {
            process.emitWarning(value);
        }
    } catch (error) {
        throw coded(error);
    }
}

export function onWarningNative(listener) {
    const handler = warning => {
        const error = warning instanceof Error ? warning : new Error(messageOf(warning));
        const type = typeof error.name === "string" && error.name.length > 0
            ? error.name
            : "Warning";
        const code = typeof error.code === "string" ? error.code : null;
        const detail = typeof error.detail === "string" ? error.detail : null;
        listener(error, type, code, detail);
    };
    process.on("warning", handler);
    return () => {
        process.removeListener("warning", handler);
    };
}
