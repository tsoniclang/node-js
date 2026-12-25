import { Headers, HeaderSnapshot, validateHeaderNameStrict } from "../http/headers";

function invalidHeaderValue(name: string): void {
    throw new Error("ERR_HTTP2_INVALID_HEADER_VALUE: Invalid value for header " + name);
}

function checkPseudoHeader(name: string, mode: uint32): void {
    if (mode === 0) {
        if (name !== ":method" && name !== ":path" && name !== ":scheme" && name !== ":authority") {
            invalidHeaderValue(name);
        }
        return;
    }
    if (mode === 1) {
        if (name !== ":status") {
            invalidHeaderValue(name);
        }
        return;
    }
    invalidHeaderValue(name);
}

function snapshotHeaders(headers: Headers, mode: uint32): HeaderSnapshot {
    const names = headers.names();
    let copiedValues: string[][] = [];
    for (const name of names) {
        const pseudo = name.startsWith(":");
        if (pseudo) {
            checkPseudoHeader(name, mode);
        } else {
            validateHeaderNameStrict(name);
        }
        const values = headers.getValues(name);
        if (pseudo && (values.count !== 1 || values[0].isEmpty)) invalidHeaderValue(name);
        copiedValues.add(move(values));
    }
    return { names: move(names), values: move(copiedValues) };
}

export function snapshotRequestHeaders(headers: Headers): HeaderSnapshot {
    return snapshotHeaders(headers, 0);
}

export function snapshotResponseHeaders(headers: Headers): HeaderSnapshot {
    return snapshotHeaders(headers, 1);
}

export function snapshotTrailerHeaders(headers: Headers): HeaderSnapshot {
    return snapshotHeaders(headers, 2);
}
