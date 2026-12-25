import { finishOnce } from "../events/transport.mjs";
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
    return Object.entries(NodeSTATUS_CODES).map(([code, message]) => ({ code: Number(code), message }));
}

export function createServerNative(keepAliveTimeout, headersTimeout, requestTimeout) {
    try {
        const options = {};
        if (keepAliveTimeout !== null) options.keepAliveTimeout = keepAliveTimeout;
        if (headersTimeout !== null) options.headersTimeout = headersTimeout;
        if (requestTimeout !== null) options.requestTimeout = requestTimeout;
        return nodeCreateServer(options);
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
    return Object.keys(record);
}

export function headerValues(message, trailers, name) {
    return headerRecord(message, trailers)[name].slice();
}

export function readIncomingFields(message) {
    return {
        method: typeof message.method === "string" ? message.method : null,
        url: message.url,
        statusCode: typeof message.statusCode === "number" ? message.statusCode : null,
        statusMessage: typeof message.statusMessage === "string" ? message.statusMessage : null,
        httpVersion: message.httpVersion,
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
    return response.statusCode;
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
        keepAliveTimeout: server.keepAliveTimeout,
        headersTimeout: server.headersTimeout,
        requestTimeout: server.requestTimeout,
        timeout: server.timeout,
        maxHeadersCount: typeof server.maxHeadersCount === "number" ? server.maxHeadersCount : 0,
        maxRequestsPerSocket: typeof server.maxRequestsPerSocket === "number" ? server.maxRequestsPerSocket : 0
    };
}

export { serverAddressFields } from "../net.mjs";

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
        const finish = finishOnce(resolve, reject, cleanup);
        function cleanup() {
            server.removeListener("listening", onListening);
            server.removeListener("error", onError);
            server.removeListener("close", onClose);
        }
        function onListening() {
            finish();
        }
        function onError(error) {
            finish(coded(error));
        }
        function onClose() {
            finish(premature());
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
            finish(coded(error));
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
