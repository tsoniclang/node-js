import assert from "node:assert/strict";
import { createServer, IncomingMessage, ServerResponse } from "node:http";
import { Socket } from "node:net";
import { guardResponse, guardServer, listenServer } from "../../src/http/messages-native.mjs";
import { onMessageAborted, onMessageError, onMessageTimeout, onResponseError, onResponseTimeout } from "../../src/http/events-native.mjs";
import { sendText } from "../../src/http/stream-native.mjs";

const failure = Object.assign(new Error("port busy"), { code: "EADDRINUSE" });
for (const event of ["error", "close"]) {
    const server = createServer();
    guardServer(server);
    const ready = listenServer(server, 0, "127.0.0.1");
    server.emit(event, failure);
    await assert.rejects(ready, event === "error" ? /^Error: EADDRINUSE:/ : /^Error: ERR_STREAM_PREMATURE_CLOSE:/);
    server.close();
}
const socket = new Socket();
const message = new IncomingMessage(socket);
const response = new ServerResponse(message);
guardResponse(response);
const callbacks = [];
const abort = onMessageAborted(message, () => callbacks.push("aborted"));
const inputTimeout = onMessageTimeout(message, () => callbacks.push("read"));
const outputTimeout = onResponseTimeout(response, () => callbacks.push("write"));
const inputError = onMessageError(message, error => callbacks.push(error.message));
const outputError = onResponseError(response, error => callbacks.push(error.message));
message.emit("timeout");
response.emit("timeout");
message.emit("aborted");
message.emit("error", new Error("read failed"));
response.emit("error", new Error("write failed"));
assert.deepEqual(callbacks, ["read", "write", "aborted", "read failed", "write failed"]);
for (const remove of [abort, inputTimeout, outputTimeout, inputError, outputError]) remove();
for (const event of ["close", "abort"]) {
    const pending = sendText(response, "pending", false);
    response.emit(event);
    await assert.rejects(pending, event === "abort" ? /^Error: ECONNRESET:/ : /^Error: ERR_STREAM_PREMATURE_CLOSE:/);
}
socket.destroy();
