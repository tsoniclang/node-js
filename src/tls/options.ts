import type { SecureContext } from "../tls";
import { checkPort } from "../net/addresses";

export class PeerCertificate {
    readonly subject: string;
    readonly issuer: string;
    readonly subjectAltName: string;
    readonly validFrom: string;
    readonly validTo: string;
    readonly fingerprint256: string;

    constructor(
        subject: string,
        issuer: string,
        subjectAltName: string,
        validFrom: string,
        validTo: string,
        fingerprint256: string
    ) {
        this.subject = subject;
        this.issuer = issuer;
        this.subjectAltName = subjectAltName;
        this.validFrom = validFrom;
        this.validTo = validTo;
        this.fingerprint256 = fingerprint256;
    }
}

export class SecureContextOptions {
    key: string | null;
    cert: string | null;
    pfx: string | uint8[] | null;
    ca: string | null;
    passphrase: string | null;
    ciphers: string | null;
    sigalgs: string | null;
    ecdhCurve: string | null;
    secureProtocol: string | null;
    minVersion: string | null;
    maxVersion: string | null;

    constructor() {
        this.key = null;
        this.cert = null;
        this.pfx = null;
        this.ca = null;
        this.passphrase = null;
        this.ciphers = null;
        this.sigalgs = null;
        this.ecdhCurve = null;
        this.secureProtocol = null;
        this.minVersion = null;
        this.maxVersion = null;
    }
}

export class ServerOptions {
    key: string | null;
    cert: string | null;
    pfx: string | uint8[] | null;
    ca: string | null;
    passphrase: string | null;
    requestCert: boolean | null;
    rejectUnauthorized: boolean | null;
    minVersion: string | null;
    maxVersion: string | null;
    ciphers: string | null;
    sigalgs: string | null;
    ecdhCurve: string | null;
    secureProtocol: string | null;
    ticketKeys: uint8[] | null;
    alpnProtocols: string[] | null;
    sniCallback: ((servername: string) => SecureContext | null) | null;
    alpnCallback: ((servername: string, protocols: string[]) => string | null) | null;

    constructor() {
        this.key = null;
        this.cert = null;
        this.pfx = null;
        this.ca = null;
        this.passphrase = null;
        this.requestCert = null;
        this.rejectUnauthorized = null;
        this.minVersion = null;
        this.maxVersion = null;
        this.ciphers = null;
        this.sigalgs = null;
        this.ecdhCurve = null;
        this.secureProtocol = null;
        this.ticketKeys = null;
        this.alpnProtocols = null;
        this.sniCallback = null;
        this.alpnCallback = null;
    }

    constructor(key: owned<string>, cert: owned<string>) {
        this.key = key;
        this.cert = cert;
        this.pfx = null;
        this.ca = null;
        this.passphrase = null;
        this.requestCert = null;
        this.rejectUnauthorized = null;
        this.minVersion = null;
        this.maxVersion = null;
        this.ciphers = null;
        this.sigalgs = null;
        this.ecdhCurve = null;
        this.secureProtocol = null;
        this.ticketKeys = null;
        this.alpnProtocols = null;
        this.sniCallback = null;
        this.alpnCallback = null;
    }
}

export class ConnectOptions {
    host: string;
    port: uint32;
    servername: string | null;
    ca: string | null;
    cert: string | null;
    key: string | null;
    pfx: string | uint8[] | null;
    passphrase: string | null;
    ciphers: string | null;
    sigalgs: string | null;
    ecdhCurve: string | null;
    secureProtocol: string | null;
    rejectUnauthorized: boolean | null;
    minVersion: string | null;
    maxVersion: string | null;
    alpnProtocols: string[] | null;

    constructor(host: string, port: uint32) {
        checkPort(port);
        this.host = host;
        this.port = port;
        this.servername = null;
        this.ca = null;
        this.cert = null;
        this.key = null;
        this.pfx = null;
        this.passphrase = null;
        this.ciphers = null;
        this.sigalgs = null;
        this.ecdhCurve = null;
        this.secureProtocol = null;
        this.rejectUnauthorized = null;
        this.minVersion = null;
        this.maxVersion = null;
        this.alpnProtocols = null;
    }
}

export function checkVersion(value: string | null, name: string): void {
    if (value === null) {
        return;
    }
    if (value === "TLSv1" || value === "TLSv1.1" || value === "TLSv1.2" || value === "TLSv1.3") {
        return;
    }
    throw new Error("ERR_INVALID_ARG_VALUE: The " + name + " must be TLSv1, TLSv1.1, TLSv1.2 or TLSv1.3");
}

export function validateCredentials(
    key: string | null, cert: string | null, pfx: string | uint8[] | null,
    minVersion: string | null, maxVersion: string | null
): void {
    requireCredential(key, cert, pfx);
    checkVersion(minVersion, "minVersion");
    checkVersion(maxVersion, "maxVersion");
}

function requireCredential(
    key: string | null,
    cert: string | null,
    pfx: string | uint8[] | null
): void {
    if (pfx !== null) {
        return;
    }
    if (key === null || cert === null) {
        throw new Error("ERR_INVALID_ARG_VALUE: A credential such as pfx or key and cert must be provided");
    }
}

function requirePair(key: string | null, cert: string | null): void {
    if (key === null && cert === null) {
        return;
    }
    if (key === null || cert === null) {
        throw new Error("ERR_INVALID_ARG_VALUE: key and cert must be provided together");
    }
}

export function validateConnectOptions(options: ConnectOptions): void {
    checkPort(options.port);
    checkVersion(options.minVersion, "minVersion");
    checkVersion(options.maxVersion, "maxVersion");
    requirePair(options.key, options.cert);
}

export function validateSecureContextOptions(options: SecureContextOptions): void {
    validateCredentials(options.key, options.cert, options.pfx, options.minVersion, options.maxVersion);
}

export function validateServerOptions(options: ServerOptions): void {
    validateCredentials(options.key, options.cert, options.pfx, options.minVersion, options.maxVersion);
    if (options.ticketKeys !== null && options.ticketKeys.count !== 48) {
        throw new Error("ERR_INVALID_ARG_VALUE: The ticket keys must be exactly 48 bytes");
    }
}

export function validateTicketKeys(keys: Slice<uint8>): void {
    if (keys.count !== 48) {
        throw new Error("ERR_INVALID_ARG_VALUE: The ticket keys must be exactly 48 bytes");
    }
}
