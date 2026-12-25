import {
    Agent as NodeAgent,
    createServer as nodeCreateServer,
    globalAgent as nodeGlobalAgent,
    request as nodeRequest
} from "https";
import { coded } from "./internal/transport.mjs";
import { headerObject } from "./http/base-native.mjs";
import { buildServerOptions, buildConnectOptions, buildContextOptions } from "./internal/tls-options.mjs";
export { setSecureContextNode, setTicketKeysNode, getTicketKeysNode, onSecureConnection } from "./tls.mjs";

export function createAgent(
    keepAlive,
    keepAliveMsecs,
    maxSockets,
    maxTotalSockets,
    maxFreeSockets,
    timeout,
    scheduling,
    ca,
    cert,
    key,
    passphrase,
    servername,
    rejectUnauthorized,
    pfx,
    ciphers,
    sigalgs,
    ecdhCurve
) {
    const options = buildContextOptions(
        key, cert, pfx, ca, passphrase, ciphers, sigalgs, ecdhCurve, null, null, null
    );
    if (keepAlive !== null) options.keepAlive = keepAlive;
    if (keepAliveMsecs !== null) options.keepAliveMsecs = keepAliveMsecs;
    if (maxSockets !== null) options.maxSockets = maxSockets;
    if (maxTotalSockets !== null) options.maxTotalSockets = maxTotalSockets;
    if (maxFreeSockets !== null) options.maxFreeSockets = maxFreeSockets;
    if (timeout !== null) options.timeout = timeout;
    if (scheduling !== null) options.scheduling = scheduling;
    if (servername !== null) options.servername = servername;
    if (rejectUnauthorized !== null) options.rejectUnauthorized = rejectUnauthorized;
    try {
        return new NodeAgent(options);
    } catch (error) {
        throw coded(error);
    }
}

export function globalAgentNode() {
    return nodeGlobalAgent;
}

export function destroyAgentNode(agent) {
    try {
        agent.destroy();
    } catch (error) {
        throw coded(error);
    }
}

export function createServerNode(
    key, cert, pfx, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion,
    ciphers, sigalgs, ecdhCurve, secureProtocol, ticketKeys, alpnProtocols, select, negotiate,
    keepAliveTimeout, headersTimeout, requestTimeout, maxHeadersCount, maxRequestsPerSocket
) {
    try {
        const options = buildServerOptions(
            key, cert, pfx, ca, passphrase, requestCert, rejectUnauthorized, minVersion, maxVersion,
            ciphers, sigalgs, ecdhCurve, secureProtocol, ticketKeys, alpnProtocols, select, negotiate
        );
        if (keepAliveTimeout !== null) options.keepAliveTimeout = keepAliveTimeout;
        if (headersTimeout !== null) options.headersTimeout = headersTimeout;
        if (requestTimeout !== null) options.requestTimeout = requestTimeout;
        const server = nodeCreateServer(options);
        if (maxHeadersCount !== null) server.maxHeadersCount = maxHeadersCount;
        if (maxRequestsPerSocket !== null) server.maxRequestsPerSocket = maxRequestsPerSocket;
        return server;
    } catch (error) {
        throw coded(error);
    }
}

export function getConnectionsNative(server) {
    return new Promise((resolve, reject) => {
        try {
            server.getConnections((error, count) => {
                if (error) {
                    reject(coded(error));
                } else {
                    resolve(count);
                }
            });
        } catch (error) {
            reject(coded(error));
        }
    });
}

export function guardServer(server) {
    server.on("tlsClientError", error => server.emit("error", coded(error)));
}

export function requestNode(
    hostname, port, path, method, timeout, setHost, ca, cert, key, pfx, passphrase, ciphers,
    sigalgs, ecdhCurve, secureProtocol, servername, rejectUnauthorized, minVersion, maxVersion,
    alpnProtocols, names, values, agent
) {
    try {
        const options = buildConnectOptions(
            hostname, port, servername, ca, cert, key, pfx, passphrase, ciphers, sigalgs,
            ecdhCurve, secureProtocol, rejectUnauthorized, minVersion, maxVersion, alpnProtocols
        );
        options.agent = agent;
        if (path !== null) options.path = path;
        if (method !== null) options.method = method;
        if (timeout !== null) options.timeout = timeout;
        if (setHost !== null) options.setHost = setHost;
        if (names.length) options.headers = headerObject(names, values);
        return nodeRequest(options);
    } catch (error) {
        throw coded(error);
    }
}

export function requestUrlNode(url, method) {
    try {
        if (method === null) {
            return nodeRequest(url);
        }
        return nodeRequest(url, { method: method });
    } catch (error) {
        throw coded(error);
    }
}
