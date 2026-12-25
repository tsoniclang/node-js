import type { Agent as NodeAgent } from "https";
import type { Server as NodeServer } from "http";
import type { TLSSocket as NodeTLSSocket } from "tls";

export declare class ServerHandle implements ImplicitlyCopyable {
    constructor(server: NodeServer);
    native(): NodeServer;
}

export declare function destroySecureSocket(socket: NodeTLSSocket): void;

export class AgentSlot {
    value: NodeAgent;
    constructor(value: NodeAgent) { this.value = value; }
}
