import {
    createServer as nodeCreateServer,
    connect as nodeConnect,
    createSecureContext as nodeCreateSecureContext,
    checkServerIdentity as nodeCheckServerIdentity,
    getCiphers as nodeGetCiphers,
    DEFAULT_MIN_VERSION as nodeDefaultMinVersion,
    DEFAULT_MAX_VERSION as nodeDefaultMaxVersion
} from "tls";
import { Buffer } from "buffer";
import { coded, premature, subscribe } from "./internal/transport.mjs";

function copyPfx(pfx) {
    if (pfx === null || pfx === undefined) return null;
    if (typeof pfx === "string") return pfx;
    return Buffer.from(pfx);
}

function buildServerOptions(
    key, cert, pfx, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion,
    ciphers, sigalgs, ecdhCurve, secureProtocol, ticketKeys, alpnProtocols
) {
    const options = {};
    if (key !== null) options.key = key;
    if (cert !== null) options.cert = cert;
    const copiedPfx = copyPfx(pfx);
    if (copiedPfx !== null) options.pfx = copiedPfx;
    if (ca !== null) options.ca = ca;
    if (passphrase !== null) options.passphrase = passphrase;
    if (requestCert !== null) options.requestCert = requestCert;
    if (rejectUnauthorized !== null) options.rejectUnauthorized = rejectUnauthorized;
    if (minVersion !== null) options.minVersion = minVersion;
    if (maxVersion !== null) options.maxVersion = maxVersion;
    if (ciphers !== null) options.ciphers = ciphers;
    if (sigalgs !== null) options.sigalgs = sigalgs;
    if (ecdhCurve !== null) options.ecdhCurve = ecdhCurve;
    if (secureProtocol !== null) options.secureProtocol = secureProtocol;
    if (ticketKeys !== null) options.ticketKeys = Buffer.from(ticketKeys);
    if (alpnProtocols !== null) options.ALPNProtocols = alpnProtocols.slice();
    return options;
}

export function createServerNode(
    key, cert, pfx, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion,
    ciphers, sigalgs, ecdhCurve, secureProtocol, ticketKeys, alpnProtocols, select, negotiate
) {
    try {
        const options = buildServerOptions(
            key, cert, pfx, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion,
            ciphers, sigalgs, ecdhCurve, secureProtocol, ticketKeys, alpnProtocols
        );
        if (select !== null) {
            options.SNICallback = (name, done) => {
                let context;
                try { context = select(name); }
                catch (error) { done(coded(error)); return; }
                done(null, context ?? undefined);
            };
        }
        if (negotiate !== null) {
            options.ALPNCallback = ({ servername, protocols }) => negotiate(servername ?? "", protocols) ?? undefined;
        }
        return nodeCreateServer(options);
    } catch (error) {
        throw coded(error);
    }
}

function buildConnectOptions(
    host, port, servername, ca, cert, key, pfx, passphrase, ciphers, sigalgs,
    ecdhCurve, secureProtocol, rejectUnauthorized, minVersion, maxVersion, alpnProtocols
) {
    const options = { host: host, port: port };
    if (servername !== null) options.servername = servername;
    if (ca !== null) options.ca = ca;
    if (cert !== null) options.cert = cert;
    if (key !== null) options.key = key;
    const copiedPfx = copyPfx(pfx);
    if (copiedPfx !== null) options.pfx = copiedPfx;
    if (passphrase !== null) options.passphrase = passphrase;
    if (ciphers !== null) options.ciphers = ciphers;
    if (sigalgs !== null) options.sigalgs = sigalgs;
    if (ecdhCurve !== null) options.ecdhCurve = ecdhCurve;
    if (secureProtocol !== null) options.secureProtocol = secureProtocol;
    if (rejectUnauthorized !== null) options.rejectUnauthorized = rejectUnauthorized;
    if (minVersion !== null) options.minVersion = minVersion;
    if (maxVersion !== null) options.maxVersion = maxVersion;
    if (alpnProtocols !== null) options.ALPNProtocols = alpnProtocols.slice();
    return options;
}

export function connectNode(
    host, port, servername, ca, cert, key, pfx, passphrase, ciphers, sigalgs,
    ecdhCurve, secureProtocol, rejectUnauthorized, minVersion, maxVersion, alpnProtocols
) {
    try {
        return nodeConnect(buildConnectOptions(
            host, port, servername, ca, cert, key, pfx, passphrase, ciphers, sigalgs,
            ecdhCurve, secureProtocol, rejectUnauthorized, minVersion, maxVersion, alpnProtocols
        ));
    } catch (error) {
        throw coded(error);
    }
}

function buildContextOptions(
    key, cert, pfx, ca, passphrase, ciphers, sigalgs, ecdhCurve,
    secureProtocol, minVersion, maxVersion
) {
    const options = {};
    if (key !== null) options.key = key;
    if (cert !== null) options.cert = cert;
    const copiedPfx = copyPfx(pfx);
    if (copiedPfx !== null) options.pfx = copiedPfx;
    if (ca !== null) options.ca = ca;
    if (passphrase !== null) options.passphrase = passphrase;
    if (ciphers !== null) options.ciphers = ciphers;
    if (sigalgs !== null) options.sigalgs = sigalgs;
    if (ecdhCurve !== null) options.ecdhCurve = ecdhCurve;
    if (secureProtocol !== null) options.secureProtocol = secureProtocol;
    if (minVersion !== null) options.minVersion = minVersion;
    if (maxVersion !== null) options.maxVersion = maxVersion;
    return options;
}

export function createSecureContextNode(
    key, cert, pfx, ca, passphrase, ciphers, sigalgs, ecdhCurve,
    secureProtocol, minVersion, maxVersion
) {
    try {
        return nodeCreateSecureContext(buildContextOptions(
            key, cert, pfx, ca, passphrase, ciphers, sigalgs, ecdhCurve,
            secureProtocol, minVersion, maxVersion
        ));
    } catch (error) {
        throw coded(error);
    }
}

export function waitSecureConnect(socket) {
    return new Promise((resolve, reject) => {
        if (socket.errored) {
            reject(coded(socket.errored));
            return;
        }
        if (socket.destroyed) {
            reject(premature());
            return;
        }
        let settled = false;
        function cleanup() {
            socket.removeListener("secureConnect", onSecureConnect);
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function finish(action) {
            if (settled) return;
            settled = true;
            cleanup();
            action();
        }
        function onSecureConnect() { finish(() => resolve()); }
        function onError(error) { finish(() => reject(coded(error))); }
        function onClose() {
            if (socket.errored) finish(() => reject(coded(socket.errored)));
            else if (socket.authorizationError) finish(() => reject(coded(socket.authorizationError)));
            else finish(() => reject(premature()));
        }
        socket.on("secureConnect", onSecureConnect);
        socket.on("error", onError);
        socket.on("close", onClose);
    });
}

export function setSecureContextNode(
    server, key, cert, pfx, ca, passphrase, ciphers, sigalgs, ecdhCurve,
    secureProtocol, minVersion, maxVersion
) {
    try {
        server.setSecureContext(buildContextOptions(
            key, cert, pfx, ca, passphrase, ciphers, sigalgs, ecdhCurve,
            secureProtocol, minVersion, maxVersion
        ));
    } catch (error) {
        throw coded(error);
    }
}

export function setTicketKeysNode(server, keys) {
    try {
        server.setTicketKeys(Buffer.from(keys));
    } catch (error) {
        throw coded(error);
    }
}

export function getTicketKeysNode(server) {
    try {
        return new Uint8Array(server.getTicketKeys());
    } catch (error) {
        throw coded(error);
    }
}

function subjectText(value) {
    if (typeof value === "string") return value;
    if (value !== null && value !== undefined && typeof value === "object") {
        try {
            return JSON.stringify(value);
        } catch {
            return null;
        }
    }
    return null;
}

export function peerCertificate(socket) {
    const cert = socket.getPeerCertificate();
    if (!cert || !Object.keys(cert).length) return null;
    return {
        subject: subjectText(cert.subject) ?? "",
        issuer: subjectText(cert.issuer) ?? "",
        subjectAltName: cert.subjectaltname ?? "",
        validFrom: cert.valid_from ?? "",
        validTo: cert.valid_to ?? "",
        fingerprint256: cert.fingerprint256 ?? ""
    };
}

export function socketCipherName(socket) {
    try {
        const cipher = socket.getCipher();
        return cipher !== null && cipher !== undefined && typeof cipher.name === "string"
            ? cipher.name
            : null;
    } catch {
        return null;
    }
}

export function socketProtocol(socket) {
    try {
        const value = socket.getProtocol();
        return typeof value === "string" && value !== "unknown" ? value : null;
    } catch {
        return null;
    }
}

export function socketAlpnProtocol(socket) {
    return typeof socket.alpnProtocol === "string" ? socket.alpnProtocol : null;
}

export function socketServername(socket) {
    return typeof socket.servername === "string" ? socket.servername : null;
}

export function socketAuthorized(socket) {
    if (socket.secureConnecting) return null;
    return socket.authorized === true;
}

export function setServernameNative(socket, name) {
    try {
        if (typeof socket.setServername !== "function") {
            throw new Error("ERR_METHOD_NOT_IMPLEMENTED: setServername is not available");
        }
        socket.setServername(name);
    } catch (error) {
        throw coded(error);
    }
}

function parseSubject(text) {
    if (typeof text === "string" && text.startsWith("{")) {
        try {
            const parsed = JSON.parse(text);
            if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
        } catch {
        }
    }
    if (typeof text === "string" && text.startsWith("CN=")) {
        return { CN: text.slice(3).split(/\n|, /)[0] };
    }
    return { CN: text };
}

export function checkServerIdentityNative(
    hostname, subject, issuer, subjectAltName, validFrom, validTo, fingerprint256
) {
    try {
        const cert = {
            subject: parseSubject(subject),
            issuer: parseSubject(issuer),
            subjectaltname: subjectAltName,
            valid_from: validFrom,
            valid_to: validTo,
            fingerprint256: fingerprint256
        };
        const error = nodeCheckServerIdentity(hostname, cert);
        if (error === null || error === undefined) return null;
        return coded(error).message;
    } catch (error) {
        return coded(error).message;
    }
}

export function defaultMinVersion() { return nodeDefaultMinVersion; }
export function defaultMaxVersion() { return nodeDefaultMaxVersion; }

export function getCiphersNative() {
    try {
        return nodeGetCiphers();
    } catch (error) {
        throw coded(error);
    }
}

export function guardServer(server) {
    server.on("error", () => {});
    server.on("tlsClientError", (error, socket) => {
        if (socket !== null && socket !== undefined && !socket.destroyed) {
            try {
                socket.destroy();
            } catch {
            }
        }
        try {
            server.emit("error", coded(error));
        } catch {
        }
    });
}

export function guardSecureConnections(server) {
    server.on("secureConnection", (socket) => {
        if (server.listenerCount("secureConnection") === 1) {
            if (socket !== null && socket !== undefined && !socket.destroyed) socket.destroy();
        }
    });
}

export function onSecureConnection(server, sink) {
    return subscribe(server, "secureConnection", (socket) => sink(socket));
}

export function onSecureConnect(socket, sink) {
    return subscribe(socket, "secureConnect", () => sink());
}

export {
    socketStream as tlsStream,
    waitListening,
    closeServer,
    getConnectionsNative,
    serverAddressText,
    serverAddressFamily,
    serverAddressPort,
    socketRemoteText,
    socketRemoteFamily,
    socketRemotePort,
    socketLocalText,
    socketLocalFamily,
    socketLocalPort,
    socketIsConnected,
    socketIsDestroyed,
    socketBytesRead,
    socketBytesWritten,
    finishedSocket,
    onServerListening,
    onServerError,
    onServerClose,
    onSocketTimeout,
    onSocketDrain,
    onSocketError,
    onSocketClose,
    emitServerError,
    emitSocketError,
    destroySocket
} from "./net.mjs";

export class SecureContext {
    constructor(handle) {
        return handle;
    }
}
