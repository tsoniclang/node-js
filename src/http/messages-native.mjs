import {
    METHODS as NodeMETHODS,
    STATUS_CODES as NodeSTATUS_CODES,
    createServer as nodeCreateServer,
    request as nodeRequest
} from "http";
import { Agent } from "./agent-native.mjs";
import { coded, premature, headerObject, headerRecord } from "./base-native.mjs";

export function methodsNative() {
    return NodeMETHODS.slice();
}

export function statusCodesNative() {
    const entries = [];
    for (const key of Object.keys(NodeSTATUS_CODES)) {
        const code = Number(key);
        const message = NodeSTATUS_CODES[key];
        if (Number.isInteger(code) && typeof message === "string") {
            entries.push({ code: code, message: message });
        }
    }
    return entries;
}

export function createServerNative(keepAliveTimeout, headersTimeout, requestTimeout) {
    try {
        const options = {};
        let any = false;
        if (keepAliveTimeout !== null) {
            options.keepAliveTimeout = keepAliveTimeout;
            any = true;
        }
        if (headersTimeout !== null) {
            options.headersTimeout = headersTimeout;
            any = true;
        }
        if (requestTimeout !== null) {
            options.requestTimeout = requestTimeout;
            any = true;
        }
        return any ? nodeCreateServer(options) : nodeCreateServer();
    } catch (error) {
        throw coded(error);
    }
}

export function createRequestNative(
    hostname,
    port,
    protocol,
    path,
    method,
    headerNames,
    headerValues,
    timeout,
    setHost,
    agent
) {
    try {
        const options = { hostname: hostname, port: port };
        if (protocol !== null) {
            options.protocol = protocol;
        }
        if (path !== null) {
            options.path = path;
        }
        if (method !== null) {
            options.method = method;
        }
        if (headerNames.length > 0) {
            options.headers = headerObject(headerNames, headerValues);
        }
        if (timeout !== null) {
            options.timeout = timeout;
        }
        if (setHost !== null) {
            options.setHost = setHost;
        }
        if (agent !== null && agent !== undefined) {
            options.agent = Agent.nativeOf(agent);
        }
        return nodeRequest(options);
    } catch (error) {
        throw coded(error);
    }
}

export function requestUrlNative(url, method) {
    try {
        if (method === null) {
            return nodeRequest(url);
        }
        return nodeRequest(url, { method: method });
    } catch (error) {
        throw coded(error);
    }
}

export function setOutgoingHeader(message, name, values) {
    try {
        message.setHeader(name, values.length === 1 ? values[0] : values.slice());
    } catch (error) {
        throw coded(error);
    }
}

export function appendOutgoingHeader(message, name, value) {
    try {
        message.appendHeader(name, value);
    } catch (error) {
        throw coded(error);
    }
}

export function removeOutgoingHeader(message, name) {
    try {
        message.removeHeader(name);
    } catch (error) {
        throw coded(error);
    }
}

export function outgoingHeaderValues(message, name) {
    try {
        const value = message.getHeader(name);
        if (value === undefined) {
            return [];
        }
        if (Array.isArray(value)) {
            return value.slice();
        }
        if (typeof value === "string") {
            return [value];
        }
        return [String(value)];
    } catch (error) {
        throw coded(error);
    }
}

export function writeHead(response, statusCode, names, values) {
    try {
        if (names.length === 0) {
            response.writeHead(statusCode);
        } else {
            response.writeHead(statusCode, headerObject(names, values));
        }
    } catch (error) {
        throw coded(error);
    }
}

export function writeEarlyHints(response, names, values) {
    try {
        response.writeEarlyHints(headerObject(names, values));
    } catch (error) {
        throw coded(error);
    }
}

export function addTrailers(message, names, values) {
    try {
        message.addTrailers(headerObject(names, values));
    } catch (error) {
        throw coded(error);
    }
}

export function headerNames(message, trailers) {
    const record = headerRecord(message, trailers);
    const names = [];
    for (const name of Object.keys(record)) {
        names.push(String(name).toLowerCase());
    }
    return names;
}

export function headerValues(message, trailers, name) {
    const record = headerRecord(message, trailers);
    const raw = record[name.toLowerCase()];
    if (raw === undefined || raw === null) {
        return [];
    }
    if (Array.isArray(raw)) {
        const list = [];
        for (const item of raw) {
            list.push(String(item));
        }
        return list;
    }
    return [String(raw)];
}

export function readIncomingFields(message) {
    return {
        method: typeof message.method === "string" ? message.method : null,
        url: typeof message.url === "string" ? message.url : null,
        statusCode: typeof message.statusCode === "number" ? message.statusCode : null,
        statusMessage: typeof message.statusMessage === "string" ? message.statusMessage : null,
        httpVersion: typeof message.httpVersion === "string" ? message.httpVersion : "",
        complete: message.complete === true,
        aborted: message.aborted === true
    };
}

export function readOutgoingFields(message) {
    return {
        headersSent: message.headersSent === true,
        writableEnded: message.writableEnded === true
    };
}

export function responseStatusCode(response) {
    return typeof response.statusCode === "number" ? response.statusCode : 0;
}

export function setResponseStatusCode(response, value) {
    try {
        response.statusCode = value;
    } catch (error) {
        throw coded(error);
    }
}

export function readServerFields(server) {
    return {
        keepAliveTimeout: typeof server.keepAliveTimeout === "number" ? server.keepAliveTimeout : 0,
        headersTimeout: typeof server.headersTimeout === "number" ? server.headersTimeout : 0,
        requestTimeout: typeof server.requestTimeout === "number" ? server.requestTimeout : 0,
        timeout: typeof server.timeout === "number" ? server.timeout : 0,
        maxHeadersCount: typeof server.maxHeadersCount === "number" ? server.maxHeadersCount : 0,
        maxRequestsPerSocket: typeof server.maxRequestsPerSocket === "number" ? server.maxRequestsPerSocket : 0
    };
}

export function serverAddressFields(server) {
    const address = server.address();
    if (address === null || address === undefined || typeof address === "string") {
        return null;
    }
    return {
        address: typeof address.address === "string" ? address.address : "",
        family: typeof address.family === "string" ? address.family : "",
        port: typeof address.port === "number" ? address.port : 0
    };
}

export function setServerKeepAliveTimeout(server, value) {
    try {
        server.keepAliveTimeout = value;
    } catch (error) {
        throw coded(error);
    }
}

export function setServerHeadersTimeout(server, value) {
    try {
        server.headersTimeout = value;
    } catch (error) {
        throw coded(error);
    }
}

export function setServerRequestTimeout(server, value) {
    try {
        server.requestTimeout = value;
    } catch (error) {
        throw coded(error);
    }
}

export function setServerTimeout(server, value) {
    try {
        server.timeout = value;
    } catch (error) {
        throw coded(error);
    }
}

export function setServerMaxHeadersCount(server, value) {
    try {
        server.maxHeadersCount = value;
    } catch (error) {
        throw coded(error);
    }
}

export function setServerMaxRequestsPerSocket(server, value) {
    try {
        server.maxRequestsPerSocket = value;
    } catch (error) {
        throw coded(error);
    }
}

export function listenServer(server, port, host) {
    return new Promise((resolve, reject) => {
        let settled = false;
        function cleanup() {
            server.removeListener("listening", onListening);
            server.removeListener("error", onError);
            server.removeListener("close", onClose);
        }
        function finish(action) {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            action();
        }
        function onListening() {
            finish(() => resolve());
        }
        function onError(error) {
            finish(() => reject(coded(error)));
        }
        function onClose() {
            finish(() => reject(premature()));
        }
        server.on("listening", onListening);
        server.on("error", onError);
        server.on("close", onClose);
        try {
            if (host === null) {
                server.listen(port);
            } else {
                server.listen(port, host);
            }
        } catch (error) {
            finish(() => reject(coded(error)));
        }
    });
}

export function closeServer(server) {
    return new Promise((resolve, reject) => {
        try {
            server.close((error) => {
                if (error) {
                    reject(coded(error));
                } else {
                    resolve();
                }
            });
        } catch (error) {
            reject(coded(error));
        }
    });
}

export function guardServer(server) {
    server.on("error", () => {});
}

export function guardResponse(response) {
    response.on("error", () => {});
}

export function emitServerError(server, error) {
    try {
        server.emit("error", coded(error));
    } catch {
    }
}

export function emitRequestError(request, error) {
    try {
        request.emit("error", coded(error));
    } catch {
    }
}

function destroyStream(stream) {
    if (stream && stream.destroyed !== true) {
        try {
            stream.destroy();
        } catch {
        }
    }
}

export function destroyIncoming(message) {
    destroyStream(message);
}

export function destroyResponse(response) {
    destroyStream(response);
}

export function destroyRequest(request) {
    destroyStream(request);
}

export function destroyDuplex(socket) {
    destroyStream(socket);
}

export function abortRequest(request) {
    try {
        if (request.destroyed !== true && request.aborted !== true) {
            request.abort();
        }
    } catch (error) {
        throw coded(error);
    }
}
