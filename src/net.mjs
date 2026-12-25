import { finishOnce, coded, premature, writeFailure, subscribe } from "./events/transport.mjs";
import { createServer as nodeCreateServer, connect as nodeConnect } from "net";
import { finished as nodeFinished } from "stream/promises";

export function createServerNode(allowHalfOpen, pauseOnConnect, keepAlive, keepAliveInitialDelay) {
    try {
        const options = {};
        if (allowHalfOpen !== null) options.allowHalfOpen = allowHalfOpen;
        if (pauseOnConnect !== null) options.pauseOnConnect = pauseOnConnect;
        if (keepAlive !== null) options.keepAlive = keepAlive;
        if (keepAliveInitialDelay !== null) options.keepAliveInitialDelay = keepAliveInitialDelay;
        return nodeCreateServer(options);
    } catch (error) {
        throw coded(error);
    }
}

function connectOptions(host, port, localAddress, localPort, family, autoSelectFamily, autoSelectFamilyAttemptTimeout) {
    const options = { host: host, port: port };
    if (localAddress !== null) {
        options.localAddress = localAddress;
    }
    if (localPort !== null) {
        options.localPort = localPort;
    }
    if (family !== null) {
        options.family = family;
    }
    if (autoSelectFamily !== null) {
        options.autoSelectFamily = autoSelectFamily;
    }
    if (autoSelectFamilyAttemptTimeout !== null) {
        options.autoSelectFamilyAttemptTimeout = autoSelectFamilyAttemptTimeout;
    }
    return options;
}

export function connectNode(host, port, localAddress, localPort, family, autoSelectFamily, autoSelectFamilyAttemptTimeout) {
    try {
        return nodeConnect(connectOptions(
            host,
            port,
            localAddress,
            localPort,
            family,
            autoSelectFamily,
            autoSelectFamilyAttemptTimeout
        ));
    } catch (error) {
        throw coded(error);
    }
}

export function connectPathNode(path) {
    try {
        return nodeConnect({ path: path });
    } catch (error) {
        throw coded(error);
    }
}

export function connectSocketNode(socket, host, port, localAddress, localPort, family, autoSelectFamily, autoSelectFamilyAttemptTimeout) {
    try {
        socket.connect(connectOptions(
            host,
            port,
            localAddress,
            localPort,
            family,
            autoSelectFamily,
            autoSelectFamilyAttemptTimeout
        ));
    } catch (error) {
        throw coded(error);
    }
}

export function connectSocketPathNode(socket, path) {
    try {
        socket.connect({ path: path });
    } catch (error) {
        throw coded(error);
    }
}

export function waitConnect(socket) {
    return new Promise((resolve, reject) => {
        if (socket.errored) {
            reject(coded(socket.errored));
            return;
        }
        if (socket.destroyed) {
            reject(premature());
            return;
        }
        if (!socket.connecting && socket.readyState === "open") {
            resolve();
            return;
        }
        const finish = finishOnce(resolve, reject, cleanup);
        function cleanup() {
            socket.removeListener("connect", onConnect);
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function onConnect() {
            finish();
        }
        function onError(error) {
            finish(coded(error));
        }
        function onClose() {
            if (socket.errored) {
                finish(coded(socket.errored));
            } else {
                finish(premature());
            }
        }
        socket.on("connect", onConnect);
        socket.on("error", onError);
        socket.on("close", onClose);
    });
}

export function waitListening(server) {
    return new Promise((resolve, reject) => {
        if (server.listening) {
            resolve();
            return;
        }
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
    });
}

export function closeServer(server) {
    return new Promise((resolve, reject) => {
        try {
            server.close((error) => {
                if (error && error.code !== "ERR_SERVER_NOT_RUNNING") {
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

export function serverMaxConnections(server) {
    return server.maxConnections ?? 0;
}

export function setServerMaxConnections(server, value) {
    server.maxConnections = value;
}

export function serverAddressFields(server) {
    const address = server.address();
    return typeof address === "string" ? { address, family: "", port: 0 } : address;
}

export function socketRemoteFields(socket) {
    const address = socket.remoteAddress;
    if (address === undefined) return null;
    return { address, family: socket.remoteFamily, port: socket.remotePort };
}

export function socketLocalFields(socket) {
    const address = socket.localAddress;
    if (address === undefined) return null;
    return { address, family: socket.localFamily, port: socket.localPort };
}

export function socketIsConnected(socket) {
    return !socket.destroyed && !socket.connecting && socket.readyState !== "opening" && socket.readyState !== "closed";
}
export function socketIsDestroyed(socket) { return socket.destroyed === true; }
export function socketBytesRead(socket) { return socket.bytesRead; }
export function socketBytesWritten(socket) { return socket.bytesWritten; }

export function socketStream(socket) { return socket; }

function writeChunk(socket, chunk) {
    return new Promise((resolve, reject) => {
        if (socket.errored) {
            reject(coded(socket.errored));
            return;
        }
        if (socket.destroyed) {
            reject(premature());
            return;
        }
        const finish = finishOnce(resolve, reject, cleanup);
        function cleanup() {
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function onError(error) {
            finish(coded(error));
        }
        function onClose() {
            if (socket.errored) {
                finish(coded(socket.errored));
            } else {
                finish(premature());
            }
        }
        socket.on("error", onError);
        socket.on("close", onClose);
        try {
            socket.write(chunk, (error) => {
                void chunk;
                if (error) {
                    finish(writeFailure(socket, error));
                } else {
                    finish();
                }
            });
        } catch (error) {
            finish(writeFailure(socket, error));
        }
    });
}

export function writeSocketBytes(socket, data) { return writeChunk(socket, data); }
export function writeSocketString(socket, data) { return writeChunk(socket, data); }

export function endSocket(socket) {
    return new Promise((resolve, reject) => {
        if (socket.errored) {
            reject(coded(socket.errored));
            return;
        }
        if (socket.destroyed) {
            reject(premature());
            return;
        }
        if (socket.writableFinished) {
            resolve();
            return;
        }
        const finish = finishOnce(resolve, reject, cleanup);
        function cleanup() {
            socket.removeListener("finish", onFinish);
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function onFinish() {
            finish();
        }
        function onError(error) {
            finish(coded(error));
        }
        function onClose() {
            if (socket.errored) {
                finish(coded(socket.errored));
            } else if (socket.writableFinished) {
                finish();
            } else {
                finish(premature());
            }
        }
        socket.on("finish", onFinish);
        socket.on("error", onError);
        socket.on("close", onClose);
        if (!socket.writableEnded) {
            try {
                socket.end();
            } catch (error) {
                finish(coded(error));
            }
        }
    });
}

export function finishedSocket(socket) {
    return nodeFinished(socket, { cleanup: true }).then(() => undefined, (error) => Promise.reject(coded(error)));
}

export function onConnection(server, sink) {
    const listener = (socket) => sink(socket);
    return subscribe(server, "connection", listener);
}

export function onServerListening(server, sink) {
    const listener = () => sink();
    return subscribe(server, "listening", listener);
}

export function onServerError(server, sink) {
    const listener = (error) => sink(coded(error));
    return subscribe(server, "error", listener);
}

export function onServerClose(server, sink) {
    const listener = () => sink();
    return subscribe(server, "close", listener);
}

export function onSocketConnect(socket, sink) {
    const listener = () => sink();
    return subscribe(socket, "connect", listener);
}

export function onSocketClose(socket, sink) {
    const listener = (hadError) => sink(hadError === true);
    return subscribe(socket, "close", listener);
}

export function onSocketError(socket, sink) {
    const listener = (error) => sink(coded(error));
    return subscribe(socket, "error", listener);
}

export function onSocketTimeout(socket, sink) {
    const listener = () => sink();
    return subscribe(socket, "timeout", listener);
}

export function onSocketDrain(socket, sink) {
    const listener = () => sink();
    return subscribe(socket, "drain", listener);
}

export function guardServer(server) { server.on("error", () => {}); }
export function guardConnections(server) {
    server.on("connection", (socket) => {
        if (server.listenerCount("connection") === 1) socket.destroy();
    });
}

export function emitServerError(server, error) { server.emit("error", coded(error)); }
export function emitSocketError(socket, error) { socket.emit("error", coded(error)); }
export function destroySocket(socket) {
    if (!socket.destroyed) socket.destroy();
}
