import { BlockList } from "node:net";
import { coded, holdListeners } from "../events/transport.mjs";
import { StringDecoder } from "string_decoder";

export class ServerHandle {
    #server;
    #listened = false;
    #closed = false;

    constructor(server) {
        this.#server = server;
    }

    holdListeners() {
        return holdListeners(this.#server);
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

export class SocketHandle {
    #socket;
    #decoder;

    constructor(socket) {
        this.#socket = socket;
        this.#decoder = new StringDecoder("utf8");
    }

    holdListeners() {
        return holdListeners(this.#socket);
    }

    native() {
        return this.#socket;
    }

    decodeWrite(data) {
        return this.#decoder.write(data);
    }

    decodeEnd() {
        return this.#decoder.end();
    }
}

export class BlockListHandle extends BlockList {
    addAddress(address, type) {
        try { super.addAddress(address, type); }
        catch (error) { throw coded(error); }
    }

    addSubnet(network, prefixLength, type) {
        try { super.addSubnet(network, prefixLength, type); }
        catch (error) { throw coded(error); }
    }

    addRange(start, end, type) {
        try { super.addRange(start, end, type); }
        catch (error) { throw coded(error); }
    }
}

export function blockRules(handle) {
    return handle.rules;
}
