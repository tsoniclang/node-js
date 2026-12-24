import { coded, subscribe } from "../internal/transport.mjs";
import { headerObject } from "../http/base-native.mjs";

export function guardSession(session) {
    session.on("error", () => {});
}

export function closeSession(session) {
    return new Promise((resolve, reject) => {
        if (session.destroyed) return resolve();
        const finish = error => {
            session.off("close", onClose);
            session.off("error", finish);
            if (error) reject(coded(error));
            else resolve();
        };
        const onClose = () => finish();
        session.once("close", onClose);
        session.once("error", finish);
        try {
            if (!session.closed) session.close();
        } catch (error) { finish(error); }
    });
}

export function sendPing(session, payload) {
    return new Promise((resolve, reject) => {
        const cancelled = () => reject(new Error("ERR_HTTP2_PING_CANCEL: Ping cancelled"));
        if (session.destroyed || session.closed) return cancelled();
        const done = error => error ? reject(coded(error)) : resolve();
        try {
            const sent = payload === null ? session.ping(done) : session.ping(payload, done);
            if (!sent) cancelled();
        } catch (error) { reject(coded(error)); }
    });
}

function settingsSnapshot(record) {
    return {
        headerTableSize: record?.headerTableSize ?? null,
        enablePush: record?.enablePush ?? null,
        maxConcurrentStreams: record?.maxConcurrentStreams ?? null,
        initialWindowSize: record?.initialWindowSize ?? null,
        maxFrameSize: record?.maxFrameSize ?? null,
        maxHeaderListSize: record?.maxHeaderListSize ?? null
    };
}

export function localSettings(session) { return settingsSnapshot(session.localSettings); }
export function remoteSettings(session) { return settingsSnapshot(session.remoteSettings); }

export function requestStream(session, names, values, endStream, exclusive, waitForTrailers) {
    try {
        const headers = headerObject(names, values);
        const options = {};
        if (endStream !== null) {
            options.endStream = endStream;
        }
        if (exclusive !== null) {
            options.exclusive = exclusive;
        }
        if (waitForTrailers !== null) {
            options.waitForTrailers = waitForTrailers;
        }
        return session.request(headers, options);
    } catch (error) {
        throw coded(error);
    }
}

export function onSessionSettings(session, sink) {
    return subscribe(session, "remoteSettings", record => sink(settingsSnapshot(record)));
}

export function onSessionGoaway(session, sink) {
    return subscribe(session, "goaway", (code, last, data) =>
        sink(code, last, data ? new Uint8Array(data) : new Uint8Array(0)));
}

export function onSessionTimeout(session, sink) { return subscribe(session, "timeout", () => sink()); }
export function onSessionError(session, sink) { return subscribe(session, "error", (error) => sink(coded(error))); }
export function onSessionClose(session, sink) { return subscribe(session, "close", () => sink()); }
