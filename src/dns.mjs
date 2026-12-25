import {
    lookup as nodeLookup,
    lookupService as nodeLookupService,
    resolve4 as nodeResolve4,
    resolve6 as nodeResolve6,
    resolveAny as nodeResolveAny,
    resolveCaa as nodeResolveCaa,
    resolveCname as nodeResolveCname,
    resolveMx as nodeResolveMx,
    resolveNaptr as nodeResolveNaptr,
    resolveNs as nodeResolveNs,
    resolvePtr as nodeResolvePtr,
    resolveSoa as nodeResolveSoa,
    resolveSrv as nodeResolveSrv,
    resolveTlsa as nodeResolveTlsa,
    resolveTxt as nodeResolveTxt,
    reverse as nodeReverse,
    setServers as nodeSetServers,
    Resolver as NodeResolver
} from "dns/promises";

export class NodeAnyRecord {}

// Node DNS errors put the code after query text; the library contract puts it first.
function coded(error) {
    if (error !== null && typeof error === "object") {
        const code = error.code;
        if (typeof code === "string" && code.length > 0) {
            const message = typeof error.message === "string" ? error.message : "";
            if (message.startsWith(code + ":")) {
                return error;
            }
            return new Error(code + ": " + message);
        }
        if (typeof error.message === "string") {
            return new Error(error.message);
        }
    }
    return new Error(String(error));
}

function sync(work) {
    try {
        return work();
    } catch (error) {
        throw coded(error);
    }
}

async function task(work) {
    try {
        return await work();
    } catch (error) {
        throw coded(error);
    }
}

function lookupOptions(family, hints, verbatim, order, all) {
    const options = { all: all };
    if (family !== 0) {
        options.family = family;
    }
    if (hints !== null) {
        options.hints = hints;
    }
    if (verbatim !== null) {
        options.verbatim = verbatim;
    }
    if (order !== null) {
        options.order = order;
    }
    return options;
}

function lookupNative(hostname, family, hints, verbatim, order, all) {
    return task(() => nodeLookup(hostname, lookupOptions(family, hints, verbatim, order, all)));
}

export function lookupOneNative(hostname, family, hints, verbatim, order) {
    return lookupNative(hostname, family, hints, verbatim, order, false);
}

export function lookupAllNative(hostname, family, hints, verbatim, order) {
    return lookupNative(hostname, family, hints, verbatim, order, true);
}

export function lookupServiceNative(address, port) {
    return task(() => nodeLookupService(address, port));
}

export function resolve4Native(hostname) {
    return task(() => nodeResolve4(hostname));
}

export function resolve6Native(hostname) {
    return task(() => nodeResolve6(hostname));
}

export function resolveCnameNative(hostname) {
    return task(() => nodeResolveCname(hostname));
}

export function resolveCaaNative(hostname) {
    return task(() => nodeResolveCaa(hostname));
}

export function resolveMxNative(hostname) {
    return task(() => nodeResolveMx(hostname));
}

export function resolveNaptrNative(hostname) {
    return task(() => nodeResolveNaptr(hostname));
}

export function resolveNsNative(hostname) {
    return task(() => nodeResolveNs(hostname));
}

export function resolvePtrNative(hostname) {
    return task(() => nodeResolvePtr(hostname));
}

export function resolveSoaNative(hostname) {
    return task(() => nodeResolveSoa(hostname));
}

export function resolveSrvNative(hostname) {
    return task(() => nodeResolveSrv(hostname));
}

export function resolveTlsaNative(hostname) {
    return task(() => nodeResolveTlsa(hostname).then(tlsaFieldsList));
}

export function resolveTxtNative(hostname) {
    return task(() => nodeResolveTxt(hostname));
}

export function resolveAnyNative(hostname) {
    return task(() => nodeResolveAny(hostname));
}

export function reverseNative(ip) {
    return task(() => nodeReverse(ip));
}

export function setServersNative(servers) {
    return sync(() => nodeSetServers(servers));
}

export function createResolverNative(timeout, tries) {
    return sync(() => {
        if (timeout === null && tries === null) {
            return new NodeResolver();
        }
        const options = {};
        if (timeout !== null) {
            options.timeout = timeout;
        }
        if (tries !== null) {
            options.tries = tries;
        }
        return new NodeResolver(options);
    });
}

export function resolverSetLocalAddressNative(resolver, ipv4, ipv6) {
    return sync(() => {
        if (ipv6 === null) {
            resolver.setLocalAddress(ipv4);
        } else {
            resolver.setLocalAddress(ipv4, ipv6);
        }
    });
}

export function resolverSetServersNative(resolver, servers) {
    return sync(() => resolver.setServers(servers));
}

export function resolverResolve4Native(resolver, hostname) {
    return task(() => resolver.resolve4(hostname));
}

export function resolverResolve6Native(resolver, hostname) {
    return task(() => resolver.resolve6(hostname));
}

export function resolverResolveCnameNative(resolver, hostname) {
    return task(() => resolver.resolveCname(hostname));
}

export function resolverResolveCaaNative(resolver, hostname) {
    return task(() => resolver.resolveCaa(hostname));
}

export function resolverResolveMxNative(resolver, hostname) {
    return task(() => resolver.resolveMx(hostname));
}

export function resolverResolveNaptrNative(resolver, hostname) {
    return task(() => resolver.resolveNaptr(hostname));
}

export function resolverResolveNsNative(resolver, hostname) {
    return task(() => resolver.resolveNs(hostname));
}

export function resolverResolvePtrNative(resolver, hostname) {
    return task(() => resolver.resolvePtr(hostname));
}

export function resolverResolveSoaNative(resolver, hostname) {
    return task(() => resolver.resolveSoa(hostname));
}

export function resolverResolveSrvNative(resolver, hostname) {
    return task(() => resolver.resolveSrv(hostname));
}

export function resolverResolveTlsaNative(resolver, hostname) {
    return task(() => resolver.resolveTlsa(hostname).then(tlsaFieldsList));
}

export function resolverResolveTxtNative(resolver, hostname) {
    return task(() => resolver.resolveTxt(hostname));
}

export function resolverResolveAnyNative(resolver, hostname) {
    return task(() => resolver.resolveAny(hostname));
}

export function resolverReverseNative(resolver, ip) {
    return task(() => resolver.reverse(ip));
}

export function anyRecordType(record) {
    return record.type;
}

function readAddressRecord(record) {
    return { address: record.address, ttl: record.ttl };
}
export const readAnyARecord = readAddressRecord;
export const readAnyAaaaRecord = readAddressRecord;

export function readAnyMxRecord(record) {
    return { exchange: record.exchange, priority: record.priority };
}

export function readAnyNaptrRecord(record) {
    return {
        flags: record.flags,
        service: record.service,
        regexp: record.regexp,
        replacement: record.replacement,
        order: record.order,
        preference: record.preference
    };
}

function readValueRecord(record) {
    return { value: record.value };
}
export const readAnyCnameRecord = readValueRecord;
export const readAnyNsRecord = readValueRecord;
export const readAnyPtrRecord = readValueRecord;

export function readAnySoaRecord(record) {
    return {
        nsname: record.nsname,
        hostmaster: record.hostmaster,
        serial: record.serial,
        refresh: record.refresh,
        retry: record.retry,
        expire: record.expire,
        minttl: record.minttl
    };
}

export function readAnySrvRecord(record) {
    return {
        name: record.name,
        port: record.port,
        priority: record.priority,
        weight: record.weight
    };
}

export function readAnyTxtRecord(record) {
    return { entries: record.entries.slice() };
}

function caaTag(record) {
    if (typeof record.tag === "string") {
        return record.tag;
    }
    if (typeof record.issue === "string") {
        return "issue";
    }
    if (typeof record.issuewild === "string") {
        return "issuewild";
    }
    if (typeof record.iodef === "string") {
        return "iodef";
    }
    if (typeof record.contactemail === "string") {
        return "contactemail";
    }
    if (typeof record.contactphone === "string") {
        return "contactphone";
    }
    return "";
}

function caaValue(record) {
    if (typeof record.value === "string") {
        return record.value;
    }
    if (typeof record.issue === "string") {
        return record.issue;
    }
    if (typeof record.issuewild === "string") {
        return record.issuewild;
    }
    if (typeof record.iodef === "string") {
        return record.iodef;
    }
    if (typeof record.contactemail === "string") {
        return record.contactemail;
    }
    if (typeof record.contactphone === "string") {
        return record.contactphone;
    }
    return "";
}

function caaFields(record) {
    return {
        critical: record.critical,
        tag: caaTag(record),
        value: caaValue(record)
    };
}
export const readCaaRecord = caaFields;
export const readAnyCaaRecord = caaFields;

function tlsaFields(record) {
    return {
        certUsage: record.certUsage,
        selector: record.selector,
        match: record.match,
        data: new Uint8Array(record.data).slice()
    };
}

function tlsaFieldsList(records) {
    return records.map(tlsaFields);
}

export const readAnyTlsaRecord = tlsaFields;
