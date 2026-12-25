import type { ListenerGroup } from "../events/transport";
import type {
    Server as NodeServer,
    TLSSocket as NodeTLSSocket
} from "tls";

export declare class SecureContextHandle implements ImplicitlyCopyable {
}

export declare class ServerHandle implements ImplicitlyCopyable {
    holdListeners(): ListenerGroup;
    constructor(server: NodeServer);
    native(): NodeServer;
    markListening(): void;
    wasListened(): boolean;
    markClosed(): void;
    wasClosed(): boolean;
}

export declare class TLSSocketHandle implements ImplicitlyCopyable {
    constructor(socket: NodeTLSSocket);
    native(): NodeTLSSocket;
    decodeWrite(data: Slice<uint8>): string;
    decodeEnd(): string;
}

export function validateTicketKeys(keys: Slice<uint8>): void {
    if (keys.count !== 48) {
        throw new Error("ERR_INVALID_ARG_VALUE: The ticket keys must be exactly 48 bytes");
    }
}
