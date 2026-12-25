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
