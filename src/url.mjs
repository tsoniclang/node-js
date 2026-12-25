import { coded } from "./internal/transport.mjs";
import { fileURLToPath as nodeFileURLToPath, format as nodeFormat, parse as nodeParse } from "url";

function queryRecords(query) {
    const records = [];
    for (const name of Object.keys(query)) {
        const value = query[name];
        if (Array.isArray(value)) {
            for (const item of value) {
                records.push({ name: name, value: item });
            }
        } else {
            records.push({ name: name, value: value });
        }
    }
    return records;
}

export function decodeAuthComponentNative(text) {
    return decodeURIComponent(text);
}

export function fileURLToPathNative(text) {
    try {
        return nodeFileURLToPath(text);
    } catch (error) {
        throw coded(error);
    }
}

export function paramsEntriesNative(params) {
    const result = [];
    for (const [name, value] of params.entries()) {
        result.push({ name: name, value: value });
    }
    return result;
}

export function paramsToStringNative(params) {
    return params.toString();
}

export function parseLegacyNative(input, parseQueryString) {
    const parsed = nodeParse(input, parseQueryString);
    const query = parseQueryString && parsed.query !== null && typeof parsed.query === "object"
        ? queryRecords(parsed.query) : [];
    return {
        protocol: parsed.protocol ?? null,
        slashes: parsed.slashes ?? null,
        auth: parsed.auth ?? null,
        host: parsed.host ?? null,
        port: parsed.port ?? null,
        hostname: parsed.hostname ?? null,
        hash: parsed.hash ?? null,
        search: parsed.search ?? null,
        query: query,
        pathname: parsed.pathname ?? null,
        path: parsed.path ?? null,
        href: parsed.href ?? null
    };
}

export function formatLegacyNative(record) {
    const query = Object.create(null);
    for (const { name, value } of record.query) {
        (query[name] ??= []).push(value);
    }
    return nodeFormat({ ...record, query });
}
