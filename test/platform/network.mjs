import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { once } from "node:events";
import { createServer as createH2Server, connect as connectH2 } from "node:http2";
import { createServer, Socket } from "node:net";
import { TLSSocket } from "node:tls";
import { waitListening as waitDatagram, disconnectNative, peerFields, boundFields,
    sendNative, connectNative, closeSocket } from "../../src/dgram.mjs";
import { onServerSessionError, onServerTimeout, waitConnectSession } from "../../src/http2.mjs";
import { closeSession, guardSession, onSessionTimeout, onSessionError } from "../../src/http2/sessions.mjs";
import { closeServer, listenServer, connectSocketPathNode, endSocket, finishedSocket, onSocketDrain, waitConnect, waitListening,
    writeSocketString } from "../../src/net.mjs";
import { onStreamTimeout, onStreamError } from "../../src/http2/streams.mjs";
import { socketAuthorized, socketAlpnProtocol, socketServername, peerCertificate,
    socketCipherName, socketProtocol, waitSecureConnect } from "../../src/tls.mjs";

const premature = /^Error: ERR_STREAM_PREMATURE_CLOSE:/;
const failure = Object.assign(new Error("reset"), { code: "ECONNRESET" });
for (const event of ["error", "close"]) {
    const expected = event === "error" ? /^Error: ECONNRESET:/ : premature;
    const datagram = createSocket("udp4");
    const listening = waitDatagram(datagram);
    datagram.emit(event, failure);
    await assert.rejects(listening, event === "error" ? expected : /^Error: ERR_SOCKET_DGRAM_NOT_RUNNING:/);
    assert.equal(datagram.listenerCount("listening"), 0);
    datagram.close();

    const server = createServer();
    const ready = waitListening(server);
    server.emit(event, failure);
    await assert.rejects(ready, expected);
    assert.equal(server.listenerCount("listening"), 0);

    const socket = new Socket();
    connectSocketPathNode(socket, "./absent-test-listener.sock");
    const connected = waitConnect(socket);
    socket.emit(event, failure);
    socket.destroy();
    await assert.rejects(connected, expected);

    for (const end of [false, true]) {
        const stream = new Socket();
        stream.cork();
        const pending = end ? endSocket(stream) : writeSocketString(stream, "held");
        stream.emit(event, failure);
        stream.destroy();
        await assert.rejects(pending, expected);
    }
}
const socket = new Socket();
let calls = 0;
const remove = onSocketDrain(socket, () => calls++);
socket.emit("drain");
remove();
socket.emit("drain");
assert.equal(calls, 1);
socket.destroy();

const broken = new Socket();
const completed = finishedSocket(broken);
broken.destroy(failure);
await assert.rejects(completed, /^Error: ECONNRESET: reset$/);
assert.equal(broken.listenerCount("error"), 0);

const tls = new TLSSocket();
const secure = waitSecureConnect(tls);
tls.destroy();
await assert.rejects(secure, premature);

const server = createServer(socket => socket.destroy());
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
    const session = connectH2("http://127.0.0.1:" + server.address().port);
    guardSession(session);
    const handshake = waitConnectSession(session);
    session.destroy();
    await assert.rejects(handshake, premature);
    session.emit("error", failure);
} finally {
    server.close();
}

const http2 = createH2Server();
http2.listen(0, "127.0.0.1");
await once(http2, "listening");
const connection = connectH2("http://127.0.0.1:" + http2.address().port);
try {
    await waitConnectSession(connection);
    const stream = connection.request({ ":path": "/" });
    const events = [];
    for (const [target, timeout, error, name] of [
        [http2, onServerTimeout, onServerSessionError, "sessionError"],
        [connection, onSessionTimeout, onSessionError, "error"],
        [stream, onStreamTimeout, onStreamError, "error"],
    ]) {
        const removeTimeout = timeout(target, () => events.push("timeout"));
        const removeError = error(target, reason => events.push(reason.message));
        target.emit("timeout");
        target.emit(name, failure);
        removeTimeout();
        removeError();
        assert.deepEqual(events.splice(0), ["timeout", "ECONNRESET: reset"]);
    }
    stream.close();
} finally {
    connection.destroy();
    http2.close();
}

// The events can precede registration. The saved socket state gives the
// same result to a late caller without leaving a second set of listeners.
for (const error of [null, failure]) {
    const target = new Socket();
    target.on("error", () => {});
    target.destroy(error);
    const expected = error ? /^Error: ECONNRESET:/ : premature;
    await assert.rejects(waitConnect(target), expected);
    await assert.rejects(writeSocketString(target, "late"), expected);
    await assert.rejects(endSocket(target), expected);
    assert.equal(target.listenerCount("connect"), 0);
    assert.equal(target.listenerCount("finish"), 0);
    const secureTarget = new TLSSocket();
    secureTarget.on("error", () => {});
    secureTarget.destroy(error);
    await assert.rejects(waitSecureConnect(secureTarget), expected);
}

const listener = createServer(peer => peer.resume());
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const open = new Socket();
try {
    open.connect(listener.address().port, "127.0.0.1");
    await once(open, "connect");
    await waitConnect(open);
    open.cork();
    open.write("x");
    const pending = endSocket(open);
    const again = endSocket(open);
    await Promise.all([pending, again]);
    assert(open.writableFinished);
    await endSocket(open);
    assert.equal(open.listenerCount("finish"), 0);
} finally {
    open.destroy();
    listener.close();
}

{
    const udp = createSocket("udp4");
    assert.throws(() => boundFields(udp), /^Error: EBADF:/);
    assert.throws(() => peerFields(udp), /^Error: ERR_SOCKET_DGRAM_NOT_CONNECTED:/);
    assert.throws(() => disconnectNative(udp), /^Error: ERR_SOCKET_DGRAM_NOT_CONNECTED:/);
    await assert.rejects(connectNative(udp, 65536, null), /^Error: ERR_SOCKET_BAD_PORT:/);
    assert.equal(udp.listenerCount("connect"), 0);
    await assert.rejects(sendNative(udp, Uint8Array.of(1), 65536, null), /^Error: ERR_SOCKET_BAD_PORT:/);
    await closeSocket(udp);
    await assert.rejects(closeSocket(udp), /^Error: ERR_SOCKET_DGRAM_NOT_RUNNING:/);
}

{
    const early = new TLSSocket();
    assert.equal(socketAuthorized(early), null);
    assert.equal(socketAlpnProtocol(early), null);
    assert.equal(socketServername(early), null);
    assert.equal(peerCertificate(early), null);
    early.destroy();
    assert.equal(socketCipherName(early), null);
    assert.equal(socketProtocol(early), null);
}

{
    const listener = createServer();
    await listenServer(listener, 0, null);
    assert(listener.address().port > 0);
    await Promise.all([closeServer(listener), closeServer(listener)]);
    assert.equal(listener.address(), null);
}

{
    const server = createH2Server();
    await listenServer(server, 0, "127.0.0.1");
    const session = connectH2("http://127.0.0.1:" + server.address().port);
    guardSession(session);
    await waitConnectSession(session);
    await Promise.all([closeSession(session), closeSession(session)]);
    assert(session.destroyed);
    await closeSession(session);
    await assert.rejects(waitConnectSession(session), premature);
    await closeServer(server);
}
