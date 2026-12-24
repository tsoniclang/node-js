import { coded, headersToArrays, subscribe } from "./base-native.mjs";

export function onRequest(server, sink) {
    return subscribe(server, "request", (request, response) => sink(request, response));
}

export function onCheckContinue(server, sink) {
    return subscribe(server, "checkContinue", (request, response) => sink(request, response));
}

export function onCheckExpectation(server, sink) {
    return subscribe(server, "checkExpectation", (request, response) => sink(request, response));
}

export function onUpgrade(server, sink) {
    return subscribe(server, "upgrade", (request, socket, head) =>
        sink(request, socket, head ? new Uint8Array(head) : new Uint8Array(0)));
}

export function onConnect(server, sink) {
    return subscribe(server, "connect", (request, socket, head) =>
        sink(request, socket, head ? new Uint8Array(head) : new Uint8Array(0)));
}

export function onClientError(server, sink) {
    return subscribe(server, "clientError", (error, socket) => sink(coded(error), socket));
}

export function onServerError(server, sink) {
    return subscribe(server, "error", (error) => sink(coded(error)));
}

export function onListening(server, sink) {
    return subscribe(server, "listening", () => sink());
}

export function onServerTimeout(server, sink) {
    return subscribe(server, "timeout", (socket) => sink(socket));
}

export function onServerClose(server, sink) {
    return subscribe(server, "close", () => sink());
}

export function onMessageAborted(message, sink) {
    return subscribe(message, "aborted", () => sink());
}

export function onMessageTimeout(message, sink) {
    return subscribe(message, "timeout", () => sink());
}

export function onMessageError(message, sink) {
    return subscribe(message, "error", (error) => sink(coded(error)));
}

export function onMessageClose(message, sink) {
    return subscribe(message, "close", () => sink());
}

export function onResponseFinish(response, sink) {
    return subscribe(response, "finish", () => sink());
}

export function onResponseTimeout(response, sink) {
    return subscribe(response, "timeout", () => sink());
}

export function onResponseError(response, sink) {
    return subscribe(response, "error", (error) => sink(coded(error)));
}

export function onResponseClose(response, sink) {
    return subscribe(response, "close", () => sink());
}

export function onRequestResponse(request, sink) {
    return subscribe(request, "response", (response) => sink(response));
}

export function onRequestInformation(request, sink) {
    return subscribe(request, "information", (info) => {
        const record = info && typeof info === "object" && info.headers && typeof info.headers === "object"
            ? info.headers
            : {};
        const arrays = headersToArrays(record);
        const statusCode = info && typeof info === "object" && typeof info.statusCode === "number"
            ? info.statusCode
            : 0;
        sink(statusCode, arrays.names, arrays.values);
    });
}

export function onRequestUpgrade(request, sink) {
    return subscribe(request, "upgrade", (response, socket, head) =>
        sink(response, socket, head ? new Uint8Array(head) : new Uint8Array(0)));
}

export function onRequestTimeout(request, sink) {
    return subscribe(request, "timeout", () => sink());
}

export function onRequestAbort(request, sink) {
    return subscribe(request, "abort", () => sink());
}

export function onRequestError(request, sink) {
    return subscribe(request, "error", (error) => sink(coded(error)));
}

export function onRequestClose(request, sink) {
    return subscribe(request, "close", () => sink());
}
