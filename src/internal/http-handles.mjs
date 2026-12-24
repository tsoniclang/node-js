export { globalAgentInstance } from "../http/agent-native.mjs";
export * from "../http/messages-native.mjs";
export * from "../http/events-native.mjs";
export * from "../http/stream-native.mjs";

export class ServerHandle {
    #server;
    #listened = false;
    #closed = false;

    constructor(server) {
        this.#server = server;
    }

    native() {
        return this.#server;
    }

    markListening() {
        this.#listened = true;
        this.#closed = false;
    }

    wasListened() {
        return this.#listened;
    }

    markClosed() {
        this.#closed = true;
    }

    wasClosed() {
        return this.#closed;
    }
}

export function messageStream(message) {
    return message;
}

export function duplexStream(socket) {
    return socket;
}
