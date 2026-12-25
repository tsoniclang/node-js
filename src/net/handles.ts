import type { Server as NodeServer, Socket as NodeSocket } from "net";

export declare class ServerHandle implements ImplicitlyCopyable {
    constructor(server: NodeServer);
    native(): NodeServer;
    markListening(): void;
    wasListened(): boolean;
    markClosed(): void;
    wasClosed(): boolean;
}

export declare class SocketHandle implements ImplicitlyCopyable {
    constructor(socket: NodeSocket);
    native(): NodeSocket;
    decodeWrite(data: Slice<uint8>): string;
    decodeEnd(): string;
}
