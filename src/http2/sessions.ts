import { EventSubscription } from "../events";
import { Headers } from "../http/headers";
import { SessionPlatform, StreamPlatform, destroySession, setSessionTimeout } from "./handles";
import { snapshotHeaders } from "./headers";
import { ClientSessionRequestOptions, Settings, SettingsSnapshot, settingsOf } from "./options";
import { ClientHttp2Stream } from "./streams";

type RequestFlags = {
    endStream: boolean | null,
    exclusive: boolean | null,
    waitForTrailers: boolean | null
};
declare function guardSession(session: SessionPlatform): void;
declare function closeSession(session: SessionPlatform): Task<void>;
declare function sendPing(session: SessionPlatform, payload: owned<uint8[] | null>): Task<void>;
declare function localSettings(session: SessionPlatform): SettingsSnapshot;
declare function remoteSettings(session: SessionPlatform): SettingsSnapshot;
declare function requestStream(session: SessionPlatform, names: string[], values: string[][], fields: RequestFlags): StreamPlatform;
declare function onSessionSettings(
    session: SessionPlatform,
    sink: owned<(settings: SettingsSnapshot) => void>
): origins<() => void, sink>;
declare function onSessionGoaway(
    session: SessionPlatform,
    sink: owned<(errorCode: uint32, lastStreamID: uint32, opaqueData: owned<uint8[]>) => void>
): origins<() => void, sink>;
declare function onSessionTimeout(session: SessionPlatform, sink: owned<() => void>): origins<() => void, sink>;
declare function onSessionError(session: SessionPlatform, sink: owned<(error: Error) => void>): origins<() => void, sink>;
declare function onSessionClose(session: SessionPlatform, sink: owned<() => void>): origins<() => void, sink>;

function settingsSink(
    handler: owned<(settings: owned<Settings>) => void>
): origins<(settings: SettingsSnapshot) => void, handler> {
    const callback = move(handler);
    return move((record: SettingsSnapshot): void => { callback(settingsOf(record)); });
}

export class ClientHttp2Session {
    private readonly handle: SessionPlatform;

    constructor(handle: owned<SessionPlatform>) {
        this.handle = move(handle);
        guardSession(this.handle);
    }

    request(headers: Headers, options: ClientSessionRequestOptions): ClientHttp2Stream {
        const snapshot = snapshotHeaders(headers);
        const native = requestStream(this.handle, snapshot.names, snapshot.values, {
            endStream: options.endStream,
            exclusive: options.exclusive,
            waitForTrailers: options.waitForTrailers
        });
        const stream = new ClientHttp2Stream(native);
        if (options.timeout !== null) {
            stream.setTimeout(options.timeout);
        }
        return move(stream);
    }

    request(headers: Headers): ClientHttp2Stream {
        return this.request(headers, new ClientSessionRequestOptions());
    }

    ping(): Task<void> { return sendPing(this.handle, null); }
    ping(data: owned<uint8[]>): Task<void> { return sendPing(this.handle, move(data)); }
    settings(): Settings { return settingsOf(localSettings(this.handle)); }
    remoteSettings(): Settings { return settingsOf(remoteSettings(this.handle)); }
    close(): Task<void> { return closeSession(this.handle); }
    destroy(): void { destroySession(this.handle); }
    setTimeout(milliseconds: uint32): void { setSessionTimeout(this.handle, milliseconds); }

    onSettings(handler: owned<(settings: owned<Settings>) => void>): origins<EventSubscription, handler> {
        const sink = settingsSink(move(handler));
        const remove = onSessionSettings(this.handle, move(sink));
        return new EventSubscription(move(remove));
    }

    onGoaway(
        handler: owned<(errorCode: uint32, lastStreamID: uint32, opaqueData: owned<uint8[]>) => void>
    ): origins<EventSubscription, handler> {
        const remove = onSessionGoaway(this.handle, move(handler));
        return new EventSubscription(move(remove));
    }

    onTimeout(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSessionTimeout(this.handle, move(callback));
        return new EventSubscription(move(remove));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSessionError(this.handle, move(callback));
        return new EventSubscription(move(remove));
    }

    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSessionClose(this.handle, move(callback));
        return new EventSubscription(move(remove));
    }
}

export class ServerHttp2Session {
    private readonly handle: SessionPlatform;

    constructor(handle: owned<SessionPlatform>) {
        this.handle = move(handle);
        guardSession(this.handle);
    }

    ping(): Task<void> { return sendPing(this.handle, null); }
    ping(data: owned<uint8[]>): Task<void> { return sendPing(this.handle, move(data)); }
    settings(): Settings { return settingsOf(localSettings(this.handle)); }
    remoteSettings(): Settings { return settingsOf(remoteSettings(this.handle)); }
    close(): Task<void> { return closeSession(this.handle); }
    destroy(): void { destroySession(this.handle); }
    setTimeout(milliseconds: uint32): void { setSessionTimeout(this.handle, milliseconds); }

    onSettings(handler: owned<(settings: owned<Settings>) => void>): origins<EventSubscription, handler> {
        const sink = settingsSink(move(handler));
        const remove = onSessionSettings(this.handle, move(sink));
        return new EventSubscription(move(remove));
    }

    onGoaway(
        handler: owned<(errorCode: uint32, lastStreamID: uint32, opaqueData: owned<uint8[]>) => void>
    ): origins<EventSubscription, handler> {
        const remove = onSessionGoaway(this.handle, move(handler));
        return new EventSubscription(move(remove));
    }

    onTimeout(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSessionTimeout(this.handle, move(callback));
        return new EventSubscription(move(remove));
    }

    onError(handler: owned<(error: Error) => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSessionError(this.handle, move(callback));
        return new EventSubscription(move(remove));
    }

    onClose(handler: owned<() => void>): origins<EventSubscription, handler> {
        const callback = move(handler);
        const remove = onSessionClose(this.handle, move(callback));
        return new EventSubscription(move(remove));
    }
}
