export class ServerHandle {
    #server;

    constructor(server) {
        this.#server = server;
    }

    native() {
        return this.#server;
    }
}

export function destroySecureSocket(socket) {
    if (socket !== null && socket !== undefined && socket.destroyed !== true) {
        try {
            socket.destroy();
        } catch {
        }
    }
}
