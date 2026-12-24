import { coded, subscribe } from "./internal/transport.mjs";
import { createSocket as nodeCreateSocket } from "dgram";

function remoteRecord(socket) {
    try {
        const found = socket.remoteAddress();
        if (found !== null && typeof found === "object") {
            return found;
        }
    } catch {
    }
    return null;
}

export function createSocketNative(family, reuseAddr, ipv6Only, recvBufferSize, sendBufferSize) {
    try {
        const options = { type: family };
        if (reuseAddr !== null) options.reuseAddr = reuseAddr;
        if (ipv6Only !== null) options.ipv6Only = ipv6Only;
        if (recvBufferSize !== null) options.recvBufferSize = recvBufferSize;
        if (sendBufferSize !== null) options.sendBufferSize = sendBufferSize;
        return nodeCreateSocket(options);
    } catch (error) {
        throw coded(error);
    }
}

function waitFor(socket, event, start) {
    return new Promise((resolve, reject) => {
        function finish(error) {
            socket.off(event, ready);
            socket.off("error", failed);
            socket.off("close", closed);
            if (error) reject(error);
            else resolve();
        }
        function ready() { finish(); }
        function failed(error) { finish(coded(error)); }
        function closed() { finish(new Error("ERR_SOCKET_DGRAM_NOT_RUNNING: Not running")); }
        socket.on(event, ready);
        socket.on("error", failed);
        socket.on("close", closed);
        try {
            if (start) start();
        } catch (error) {
            failed(error);
        }
    });
}

export function waitListening(socket) {
    return waitFor(socket, "listening");
}

export function closeSocket(socket) {
    return new Promise((resolve, reject) => {
        try {
            socket.close(() => resolve());
        } catch (error) {
            reject(coded(error));
        }
    });
}

export function sendNative(socket, message, port, address) {
    return new Promise((resolve, reject) => {
        function done(error, bytes) {
            if (error) reject(coded(error));
            else resolve(bytes);
        }
        try {
            if (port === null) socket.send(message, done);
            else if (address === null) socket.send(message, port, done);
            else socket.send(message, port, address, done);
        } catch (error) {
            reject(coded(error));
        }
    });
}

export function connectNative(socket, port, address) {
    return waitFor(socket, "connect", () => {
        if (address === null) socket.connect(port);
        else socket.connect(port, address);
    });
}

export function disconnectNative(socket) {
    try {
        socket.disconnect();
    } catch (error) {
        throw coded(error);
    }
}

export function addressText(socket) {
    try {
        const found = socket.address();
        return typeof found.address === "string" ? found.address : "";
    } catch (error) {
        throw coded(error);
    }
}

export function addressFamily(socket) {
    try {
        const found = socket.address();
        return typeof found.family === "string" ? found.family : "";
    } catch (error) {
        throw coded(error);
    }
}

export function addressPort(socket) {
    try {
        const found = socket.address();
        return typeof found.port === "number" ? found.port : 0;
    } catch (error) {
        throw coded(error);
    }
}

export function remoteAddressText(socket) {
    const found = remoteRecord(socket);
    if (found === null) return null;
    return typeof found.address === "string" ? found.address : null;
}

export function remoteAddressFamily(socket) {
    const found = remoteRecord(socket);
    if (found === null) return null;
    return typeof found.family === "string" ? found.family : null;
}

export function remoteAddressPort(socket) {
    const found = remoteRecord(socket);
    if (found === null) return null;
    return typeof found.port === "number" ? found.port : null;
}

export function onMessageNative(socket, sink) {
    return subscribe(socket, "message", (data, info) => sink(data, info.address, info.family, info.port, info.size));
}

export function onConnectNative(socket, sink) {
    const listener = () => sink();
    return subscribe(socket, "connect", listener);
}

export function onListeningNative(socket, sink) {
    const listener = () => sink();
    return subscribe(socket, "listening", listener);
}

export function onErrorNative(socket, sink) {
    const listener = (error) => sink(coded(error));
    return subscribe(socket, "error", listener);
}

export function onCloseNative(socket, sink) {
    const listener = () => sink();
    return subscribe(socket, "close", listener);
}

export function guardSocket(socket) {
    socket.on("error", () => {});
}

export function emitSocketError(socket, error) {
    socket.emit("error", coded(error));
}
