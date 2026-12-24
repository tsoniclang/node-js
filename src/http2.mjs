import {
    createServer as nodeCreateServer,
    createSecureServer as nodeCreateSecureServer,
    connect as nodeConnect
} from "http2";
import { coded, premature, subscribe } from "./internal/transport.mjs";
import { headersToArrays } from "./http/base-native.mjs";
import { buildServerOptions, buildContextOptions } from "./internal/tls-options.mjs";
import { waitListening as waitNetListening } from "./net.mjs";

export {
    emitServerError,
    closeServer,
    serverAddressText,
    serverAddressFamily,
    serverAddressPort
} from "./net.mjs";

export function listenServer(server, port, host) {
    try {
        if (host === null) server.listen(port);
        else server.listen(port, host);
    } catch (error) {
        return Promise.reject(coded(error));
    }
    return waitNetListening(server);
}

function configure(options, settings, peerMaxConcurrentStreams) {
    if (settings !== null) {
        options.settings = {};
        for (const [name, value] of Object.entries(settings)) {
            if (value !== null) options.settings[name] = value;
        }
    }
    if (peerMaxConcurrentStreams !== null) options.peerMaxConcurrentStreams = peerMaxConcurrentStreams;
    return options;
}

export function createServerNode(settings, peers) {
    try { return nodeCreateServer(configure({}, settings, peers)); }
    catch (error) { throw coded(error); }
}

export function createSecureServerNode(
    key, cert, ca, passphrase, minVersion, maxVersion, alpnProtocols, sniResolver, settings, peers
) {
    try {
        const options = buildServerOptions(
            key, cert, null, ca, passphrase, null, null, minVersion, maxVersion,
            null, null, null, null, null, alpnProtocols, sniResolver, null
        );
        return nodeCreateSecureServer(configure(options, settings, peers));
    } catch (error) { throw coded(error); }
}

export function connectNode(
    authority, ca, cert, key, passphrase, rejectUnauthorized, servername,
    minVersion, maxVersion, settings, peers
) {
    try {
        const options = buildContextOptions(
            key, cert, null, ca, passphrase, null, null, null, null, minVersion, maxVersion
        );
        if (rejectUnauthorized !== null) options.rejectUnauthorized = rejectUnauthorized;
        if (servername !== null) options.servername = servername;
        return nodeConnect(authority, configure(options, settings, peers));
    } catch (error) { throw coded(error); }
}

export function waitConnectSession(session) {
    return new Promise((resolve, reject) => {
        if (session.errored) {
            reject(coded(session.errored));
            return;
        }
        if (session.destroyed) {
            reject(premature());
            return;
        }
        let connected = session.connecting === false;
        let settingsReceived = false;
        let settled = false;
        function cleanup() {
            session.removeListener("connect", onConnect);
            session.removeListener("remoteSettings", onRemoteSettings);
            session.removeListener("error", onError);
            session.removeListener("close", onClose);
        }
        function finish(action) {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            action();
        }
        function check() {
            if (connected && settingsReceived) {
                finish(() => resolve());
            }
        }
        function onConnect() {
            connected = true;
            check();
        }
        function onRemoteSettings() {
            settingsReceived = true;
            check();
        }
        function onError(error) {
            finish(() => reject(coded(error)));
        }
        function onClose() {
            if (session.errored) {
                finish(() => reject(coded(session.errored)));
            } else {
                finish(() => reject(premature()));
            }
        }
        session.on("connect", onConnect);
        session.on("remoteSettings", onRemoteSettings);
        session.on("error", onError);
        session.on("close", onClose);
        check();
    });
}

export function guardServer(server) {
    server.on("error", () => {});
    server.on("stream", (stream) => {
        if (server.listenerCount("stream") === 1) {
            if (!stream.destroyed) stream.close();
        }
    });
}

export function guardSecureServer(server) {
    server.on("tlsClientError", (error, socket) => {
        if (socket && !socket.destroyed) socket.destroy();
        server.emit("error", coded(error));
    });
}

export function onSession(server, sink) { return subscribe(server, "session", (session) => sink(session)); }
export function onServerStream(server, sink) { return subscribe(server, "stream", (stream, headers) => sink(stream, headersToArrays(headers))); }
export function onServerSessionError(server, sink) { return subscribe(server, "sessionError", (error) => sink(coded(error))); }
export function onServerError(server, sink) { return subscribe(server, "error", (error) => sink(coded(error))); }
export function onServerTimeout(server, sink) { return subscribe(server, "timeout", () => sink()); }
export function onServerListening(server, sink) { return subscribe(server, "listening", () => sink()); }
export function onServerClose(server, sink) { return subscribe(server, "close", () => sink()); }
