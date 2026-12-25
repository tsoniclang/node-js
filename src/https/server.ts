import type { Server as NodeServer } from "http";
import type { TLSSocket as NodeTLSSocket } from "tls";
import { observeTask } from "../internal/transport";
import { emitServerError } from "../internal/http-handles";
import { destroySecureSocket } from "../internal/https-handles";
import { TLSSocket } from "../tls";
import { TLSSocketHandle } from "../internal/tls-handles";

function reportSecureConnectionFailure(server: NodeServer, socket: NodeTLSSocket, error: Error): void {
    try {
        emitServerError(server, error);
    } finally {
        destroySecureSocket(socket);
    }
}

export function secureConnectionSink(
    server: NodeServer,
    handler: owned<(socket: owned<TLSSocket>) => Task<void>>
): origins<(socket: NodeTLSSocket) => void, handler> {
    const capturedServer = server;
    const callback = move(handler);
    return move((raw: NodeTLSSocket): void => {
        const socket = new TLSSocket(new TLSSocketHandle(raw));
        const failureSocket = raw;
        try {
            const task = callback(move(socket));
            observeTask(
                move(task),
                move((error: Error) => reportSecureConnectionFailure(capturedServer, failureSocket, error))
            );
        } catch (error) {
            reportSecureConnectionFailure(capturedServer, raw, error);
        }
    });
}
