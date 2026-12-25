import { coded, subscribe } from "./events/transport.mjs";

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
    return subscribe(process, "exit", listener);
}

export function onBeforeExitNative(listener) {
    return subscribe(process, "beforeExit", listener);
}

export function onUncaughtNative(listener) {
    const handler = error => {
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
    return process.stdout.isTTY === true;
}

export function stderrIsTTY() {
    return process.stderr.isTTY === true;
}

export function stdoutColumns() {
    return process.stdout.columns ?? null;
}

export function stdoutRows() {
    return process.stdout.rows ?? null;
}

export function stderrColumns() {
    return process.stderr.columns ?? null;
}

export function stderrRows() {
    return process.stderr.rows ?? null;
}

export function stdinIsTTY() {
    return process.stdin.isTTY === true;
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
