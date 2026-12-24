import { parseIPv4, parseIPv6 } from "./ip";

export function checkPort(port: uint32): void {
    if (port > 65535) {
        throw new Error("ERR_SOCKET_BAD_PORT: Port should be >= 0 and < 65536");
    }
}

export class AddressInfo {
    readonly address: string;
    readonly family: string;
    readonly port: uint32;

    constructor(address: string, family: string, port: uint32) {
        checkPort(port);
        this.address = address;
        this.family = family;
        this.port = port;
    }
}

export class SocketAddress {
    readonly address: string;
    readonly family: string;
    readonly port: uint32;
    readonly flowlabel: uint32;

    constructor() {
        this.address = "";
        this.family = "";
        this.port = 0;
        this.flowlabel = 0;
    }

    constructor(address: string, family: string, port: uint32, flowlabel: uint32) {
        checkPort(port);
        if (flowlabel > 1048575) {
            throw new Error("ERR_OUT_OF_RANGE: The flowlabel must be at most 1048575");
        }
        if (family === "ipv4") {
            if (parseIPv4(address) === null) {
                throw new Error("ERR_INVALID_ARG_VALUE: The address must be a valid IPv4 address");
            }
        } else if (family === "ipv6") {
            if (parseIPv6(address) === null) {
                throw new Error("ERR_INVALID_ARG_VALUE: The address must be a valid IPv6 address");
            }
        } else {
            throw new Error("ERR_INVALID_ARG_VALUE: The family must be ipv4 or ipv6");
        }
        this.address = address;
        this.family = family;
        this.port = port;
        this.flowlabel = flowlabel;
    }
}

export class ConnectOptions {
    host: string;
    port: uint32;
    localAddress: string | null;
    localPort: uint32 | null;
    family: int32 | null;
    autoSelectFamily: boolean | null;
    autoSelectFamilyAttemptTimeout: uint32 | null;

    constructor(host: string, port: uint32) {
        checkPort(port);
        this.host = host;
        this.port = port;
        this.localAddress = null;
        this.localPort = null;
        this.family = null;
        this.autoSelectFamily = null;
        this.autoSelectFamilyAttemptTimeout = null;
    }
}

export class ServerOptions {
    allowHalfOpen: boolean | null;
    pauseOnConnect: boolean | null;
    keepAlive: boolean | null;
    keepAliveInitialDelay: uint32 | null;

    constructor() {
        this.allowHalfOpen = null;
        this.pauseOnConnect = null;
        this.keepAlive = null;
        this.keepAliveInitialDelay = null;
    }
}
