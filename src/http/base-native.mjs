export { coded, premature, writeFailure, subscribe } from "../internal/transport.mjs";

export function abortError() {
    return new Error("ECONNRESET: The request was aborted");
}

export function headerObject(names, values) {
    const headers = Object.create(null);
    for (let i = 0; i < names.length; i += 1) {
        const list = values[i];
        if (list.length === 1) {
            headers[names[i]] = list[0];
        } else {
            headers[names[i]] = list.slice();
        }
    }
    return headers;
}

export function headerRecord(message, trailers) {
    if (trailers) {
        if (message.trailersDistinct && typeof message.trailersDistinct === "object") {
            return message.trailersDistinct;
        }
        return message.trailers && typeof message.trailers === "object" ? message.trailers : {};
    }
    if (message.headersDistinct && typeof message.headersDistinct === "object") {
        return message.headersDistinct;
    }
    return message.headers && typeof message.headers === "object" ? message.headers : {};
}

export function headersToArrays(record) {
    const names = [];
    const values = [];
    if (record !== null && typeof record === "object") {
        for (const name of Object.keys(record)) {
            const raw = record[name];
            if (Array.isArray(raw)) {
                const list = [];
                for (const item of raw) {
                    list.push(String(item));
                }
                names.push(name);
                values.push(list);
            } else if (raw !== undefined && raw !== null) {
                names.push(name);
                values.push([String(raw)]);
            }
        }
    }
    return { names: names, values: values };
}
