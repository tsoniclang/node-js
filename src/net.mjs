import { createServer as nodeCreateServer, connect as nodeConnect } from "net";
import { finished as nodeFinished } from "stream/promises";

function coded(error) {
    if (error !== null && typeof error === "object") {
        const code = error.code;
        const message = typeof error.message === "string" ? error.message : "";
        if (typeof code === "string" && code.length > 0) {
            if (message.startsWith(code + ":")) {
                return error;
            }
            return new Error(code + ": " + message);
        }
        if (typeof error.message === "string") {
            return new Error(message);
        }
    }
    return new Error(String(error));
}

function premature() {
    return new Error("ERR_STREAM_PREMATURE_CLOSE: Premature close");
}

function writeFailure(socket, error) {
    if (socket.errored) {
        return coded(socket.errored);
    }
    if (error !== null && typeof error === "object" && error.code === "ERR_STREAM_DESTROYED") {
        return premature();
    }
    return coded(error);
}

export function createServerNode(allowHalfOpen, pauseOnConnect, keepAlive, keepAliveInitialDelay) {
    try {
        const options = {};
        let hasOption = false;
        if (allowHalfOpen !== null) {
            options.allowHalfOpen = allowHalfOpen;
            hasOption = true;
        }
        if (pauseOnConnect !== null) {
            options.pauseOnConnect = pauseOnConnect;
            hasOption = true;
        }
        if (keepAlive !== null) {
            options.keepAlive = keepAlive;
            hasOption = true;
        }
        if (keepAliveInitialDelay !== null) {
            options.keepAliveInitialDelay = keepAliveInitialDelay;
            hasOption = true;
        }
        return hasOption ? nodeCreateServer(options) : nodeCreateServer();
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
        let settled = false;
        function cleanup() {
            socket.removeListener("connect", onConnect);
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function finish(action) {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            action();
        }
        function onConnect() {
            finish(() => resolve());
        }
        function onError(error) {
            finish(() => reject(coded(error)));
        }
        function onClose() {
            if (socket.errored) {
                finish(() => reject(coded(socket.errored)));
            } else {
                finish(() => reject(premature()));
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
    const value = server.maxConnections;
    return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function setServerMaxConnections(server, value) {
    try {
        server.maxConnections = value;
    } catch (error) {
        throw coded(error);
    }
}

export function serverAddressText(server) {
    const address = server.address();
    if (address === null || address === undefined) return null;
    if (typeof address === "string") return address;
    return typeof address.address === "string" ? address.address : null;
}
export function serverAddressFamily(server) {
    const address = server.address();
    if (address === null || address === undefined || typeof address === "string") return null;
    return typeof address.family === "string" ? address.family : null;
}
export function serverAddressPort(server) {
    const address = server.address();
    if (address === null || address === undefined || typeof address === "string") return null;
    return typeof address.port === "number" ? address.port : null;
}
export function socketRemoteText(socket) { return typeof socket.remoteAddress === "string" ? socket.remoteAddress : null; }
export function socketRemoteFamily(socket) { return typeof socket.remoteFamily === "string" ? socket.remoteFamily : null; }
export function socketRemotePort(socket) { return typeof socket.remotePort === "number" ? socket.remotePort : null; }
export function socketLocalText(socket) { return typeof socket.localAddress === "string" ? socket.localAddress : null; }
export function socketLocalFamily(socket) { return typeof socket.localFamily === "string" ? socket.localFamily : null; }
export function socketLocalPort(socket) { return typeof socket.localPort === "number" ? socket.localPort : null; }
export function socketIsConnected(socket) {
    return !socket.destroyed && !socket.connecting && socket.readyState !== "opening" && socket.readyState !== "closed";
}
export function socketIsDestroyed(socket) { return socket.destroyed === true; }
export function socketBytesRead(socket) { return typeof socket.bytesRead === "number" ? socket.bytesRead : 0; }
export function socketBytesWritten(socket) { return typeof socket.bytesWritten === "number" ? socket.bytesWritten : 0; }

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
        let settled = false;
        function cleanup() {
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function finish(action) {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            action();
        }
        function onError(error) {
            finish(() => reject(coded(error)));
        }
        function onClose() {
            if (socket.errored) {
                finish(() => reject(coded(socket.errored)));
            } else {
                finish(() => reject(premature()));
            }
        }
        socket.on("error", onError);
        socket.on("close", onClose);
        try {
            socket.write(chunk, (error) => {
                void chunk;
                if (error) {
                    finish(() => reject(writeFailure(socket, error)));
                } else {
                    finish(() => resolve());
                }
            });
        } catch (error) {
            finish(() => reject(writeFailure(socket, error)));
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
        let settled = false;
        function cleanup() {
            socket.removeListener("finish", onFinish);
            socket.removeListener("error", onError);
            socket.removeListener("close", onClose);
        }
        function finish(action) {
            if (settled) {
                return;
            }
            settled = true;
            cleanup();
            action();
        }
        function onFinish() {
            finish(() => resolve());
        }
        function onError(error) {
            finish(() => reject(coded(error)));
        }
        function onClose() {
            if (socket.errored) {
                finish(() => reject(coded(socket.errored)));
            } else if (socket.writableFinished) {
                finish(() => resolve());
            } else {
                finish(() => reject(premature()));
            }
        }
        socket.on("finish", onFinish);
        socket.on("error", onError);
        socket.on("close", onClose);
        if (!socket.writableEnded) {
            try {
                socket.end();
            } catch (error) {
                finish(() => reject(coded(error)));
            }
        }
    });
}

export function finishedSocket(socket) {
    return nodeFinished(socket, { cleanup: true }).then(() => undefined, (error) => Promise.reject(coded(error)));
}

function subscribe(target, event, listener) {
    target.on(event, listener);
    return () => {
        target.removeListener(event, listener);
    };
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

export function observeTask(task, onFailure) {
    const fail = (error) => {
        try {
            onFailure(coded(error));
        } catch {
            return;
        }
    };
    try {
        task.then(() => undefined, fail);
    } catch (error) {
        fail(error);
    }
}

export function emitServerError(server, error) { server.emit("error", coded(error)); }
export function emitSocketError(socket, error) { socket.emit("error", coded(error)); }
export function destroySocket(socket) {
    if (!socket.destroyed) socket.destroy();
}
