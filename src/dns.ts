import {
    ALL as nodeALL,
    ADDRCONFIG as nodeADDRCONFIG,
    V4MAPPED as nodeV4MAPPED
} from "dns";
import type {
    CaaRecord as NodeCaaRecord,
    LookupAddress as NodeLookupAddress,
    MxRecord as NodeMxRecord,
    NaptrRecord as NodeNaptrRecord,
    SoaRecord as NodeSoaRecord,
    SrvRecord as NodeSrvRecord
} from "dns";
import type { Resolver as NodeResolver } from "dns/promises";
import {
    getDefaultResultOrder as nodeGetDefaultResultOrder,
    getServers as nodeGetServers,
    setDefaultResultOrder as nodeSetDefaultResultOrder
} from "dns/promises";
import {
    AnyAaaaRecord,
    AnyARecord,
    AnyCaaRecord,
    AnyCnameRecord,
    AnyMxRecord,
    AnyNaptrRecord,
    AnyNsRecord,
    AnyPtrRecord,
    AnySoaRecord,
    AnySrvRecord,
    AnyTlsaRecord,
    AnyTxtRecord,
    CaaRecord,
    LookupAddress,
    LookupOptions,
    LookupServiceResult,
    MxRecord,
    NaptrRecord,
    ResolverOptions,
    SoaRecord,
    SrvRecord,
    TlsaRecord
} from "./dns/records";
import type { AnyRecord } from "./dns/records";

export {
    AnyAaaaRecord,
    AnyARecord,
    AnyCaaRecord,
    AnyCnameRecord,
    AnyMxRecord,
    AnyNaptrRecord,
    AnyNsRecord,
    AnyPtrRecord,
    AnySoaRecord,
    AnySrvRecord,
    AnyTlsaRecord,
    AnyTxtRecord,
    CaaRecord,
    LookupAddress,
    LookupOptions,
    LookupServiceResult,
    MxRecord,
    NaptrRecord,
    ResolverOptions,
    SoaRecord,
    SrvRecord,
    TlsaRecord,
    type AnyRecord
} from "./dns/records";

type LookupServiceFields = { hostname: string, service: string };
type CaaFields = { critical: float64, tag: string, value: string };
type AnyAddressFields = { address: string, ttl: float64 };
type AnyValueFields = { value: string };
type AnyMxFields = { exchange: string, priority: float64 };
type AnyNaptrFields = { flags: string, service: string, regexp: string, replacement: string, order: float64, preference: float64 };
type AnySoaFields = { nsname: string, hostmaster: string, serial: float64, refresh: float64, retry: float64, expire: float64, minttl: float64 };
type AnySrvFields = { name: string, port: float64, priority: float64, weight: float64 };
type AnyTxtFields = { entries: string[] };
type TlsaFields = { certUsage: float64, selector: float64, match: float64, data: uint8[] };

declare class NodeAnyRecord implements ImplicitlyCopyable {}

declare function lookupOneNative(hostname: string, family: int32, hints: uint32 | null, verbatim: boolean | null, order: string | null): Task<NodeLookupAddress>;
declare function lookupAllNative(hostname: string, family: int32, hints: uint32 | null, verbatim: boolean | null, order: string | null): Task<NodeLookupAddress[]>;
declare function lookupServiceNative(address: string, port: uint32): Task<LookupServiceFields>;
declare function resolve4Native(hostname: string): Task<string[]>;
declare function resolve6Native(hostname: string): Task<string[]>;
declare function resolveCnameNative(hostname: string): Task<string[]>;
declare function resolveCaaNative(hostname: string): Task<NodeCaaRecord[]>;
declare function resolveMxNative(hostname: string): Task<NodeMxRecord[]>;
declare function resolveNaptrNative(hostname: string): Task<NodeNaptrRecord[]>;
declare function resolveNsNative(hostname: string): Task<string[]>;
declare function resolvePtrNative(hostname: string): Task<string[]>;
declare function resolveSoaNative(hostname: string): Task<NodeSoaRecord>;
declare function resolveSrvNative(hostname: string): Task<NodeSrvRecord[]>;
declare function resolveTlsaNative(hostname: string): Task<TlsaFields[]>;
declare function resolveTxtNative(hostname: string): Task<string[][]>;
declare function resolveAnyNative(hostname: string): Task<NodeAnyRecord[]>;
declare function reverseNative(ip: string): Task<string[]>;
declare function setServersNative(servers: string[]): void;
declare function createResolverNative(timeout: int32 | null, tries: uint32 | null): NodeResolver;
declare function resolverSetLocalAddressNative(resolver: NodeResolver, ipv4: string, ipv6: string | null): void;
declare function resolverSetServersNative(resolver: NodeResolver, servers: string[]): void;
declare function resolverResolve4Native(resolver: NodeResolver, hostname: string): Task<string[]>;
declare function resolverResolve6Native(resolver: NodeResolver, hostname: string): Task<string[]>;
declare function resolverResolveCnameNative(resolver: NodeResolver, hostname: string): Task<string[]>;
declare function resolverResolveCaaNative(resolver: NodeResolver, hostname: string): Task<NodeCaaRecord[]>;
declare function resolverResolveMxNative(resolver: NodeResolver, hostname: string): Task<NodeMxRecord[]>;
declare function resolverResolveNaptrNative(resolver: NodeResolver, hostname: string): Task<NodeNaptrRecord[]>;
declare function resolverResolveNsNative(resolver: NodeResolver, hostname: string): Task<string[]>;
declare function resolverResolvePtrNative(resolver: NodeResolver, hostname: string): Task<string[]>;
declare function resolverResolveSoaNative(resolver: NodeResolver, hostname: string): Task<NodeSoaRecord>;
declare function resolverResolveSrvNative(resolver: NodeResolver, hostname: string): Task<NodeSrvRecord[]>;
declare function resolverResolveTlsaNative(resolver: NodeResolver, hostname: string): Task<TlsaFields[]>;
declare function resolverResolveTxtNative(resolver: NodeResolver, hostname: string): Task<string[][]>;
declare function resolverResolveAnyNative(resolver: NodeResolver, hostname: string): Task<NodeAnyRecord[]>;
declare function resolverReverseNative(resolver: NodeResolver, ip: string): Task<string[]>;

declare function anyRecordType(record: NodeAnyRecord): string;
declare function readAnyARecord(record: NodeAnyRecord): AnyAddressFields;
declare function readAnyAaaaRecord(record: NodeAnyRecord): AnyAddressFields;
declare function readAnyCnameRecord(record: NodeAnyRecord): AnyValueFields;
declare function readAnyMxRecord(record: NodeAnyRecord): AnyMxFields;
declare function readAnyNaptrRecord(record: NodeAnyRecord): AnyNaptrFields;
declare function readAnyNsRecord(record: NodeAnyRecord): AnyValueFields;
declare function readAnyPtrRecord(record: NodeAnyRecord): AnyValueFields;
declare function readAnySoaRecord(record: NodeAnyRecord): AnySoaFields;
declare function readAnySrvRecord(record: NodeAnyRecord): AnySrvFields;
declare function readAnyTxtRecord(record: NodeAnyRecord): AnyTxtFields;
declare function readAnyCaaRecord(record: NodeAnyRecord): CaaFields;
declare function readAnyTlsaRecord(record: NodeAnyRecord): TlsaFields;
declare function readCaaRecord(record: NodeCaaRecord): CaaFields;

export class Resolver {
    private readonly native: NodeResolver;

    constructor() {
        this.native = createResolverNative(null, null);
    }

    constructor(options: ResolverOptions) {
        this.native = createResolverNative(options.timeout, options.tries);
    }

    setLocalAddress(ipv4: string): void {
        resolverSetLocalAddressNative(this.native, ipv4, null);
    }

    setLocalAddress(ipv4: string, ipv6: string): void {
        resolverSetLocalAddressNative(this.native, ipv4, ipv6);
    }

    setServers(servers: string[]): void {
        resolverSetServersNative(this.native, servers);
    }

    getServers(): string[] {
        return this.native.getServers();
    }

    cancel(): void {
        this.native.cancel();
    }

    async resolveCaa(hostname: string): Task<CaaRecord[]> {
        const records = await resolverResolveCaaNative(this.native, hostname);
        return toCaaRecords(records);
    }

    async resolveNaptr(hostname: string): Task<NaptrRecord[]> {
        const records = await resolverResolveNaptrNative(this.native, hostname);
        return toNaptrRecords(records);
    }

    async resolveTlsa(hostname: string): Task<TlsaRecord[]> {
        const records = await resolverResolveTlsaNative(this.native, hostname);
        return toTlsaRecords(move(records));
    }

    async resolveSoa(hostname: string): Task<SoaRecord> {
        const record = await resolverResolveSoaNative(this.native, hostname);
        return toSoaRecord(record);
    }

    async resolveAny(hostname: string): Task<AnyRecord[]> {
        const records = await resolverResolveAnyNative(this.native, hostname);
        return toAnyRecords(records);
    }

    async resolve4(hostname: string): Task<string[]> {
        const records = await resolverResolve4Native(this.native, hostname);
        return move(records);
    }

    async resolve6(hostname: string): Task<string[]> {
        const records = await resolverResolve6Native(this.native, hostname);
        return move(records);
    }

    async resolveCname(hostname: string): Task<string[]> {
        const records = await resolverResolveCnameNative(this.native, hostname);
        return move(records);
    }

    async resolveMx(hostname: string): Task<MxRecord[]> {
        const records = await resolverResolveMxNative(this.native, hostname);
        return toMxRecords(records);
    }

    async resolveNs(hostname: string): Task<string[]> {
        const records = await resolverResolveNsNative(this.native, hostname);
        return move(records);
    }

    async resolvePtr(hostname: string): Task<string[]> {
        const records = await resolverResolvePtrNative(this.native, hostname);
        return move(records);
    }

    async resolveSrv(hostname: string): Task<SrvRecord[]> {
        const records = await resolverResolveSrvNative(this.native, hostname);
        return toSrvRecords(records);
    }

    async resolveTxt(hostname: string): Task<string[][]> {
        const records = await resolverResolveTxtNative(this.native, hostname);
        return move(records);
    }

    async reverse(ip: string): Task<string[]> {
        const records = await resolverReverseNative(this.native, ip);
        return move(records);
    }
}

function familyValue(family: int32 | null): int32 {
    if (family === null) {
        return 0;
    }
    if (family === 4 || family === 6) {
        return family;
    }
    throw new Error("ERR_INVALID_ARG_VALUE: The DNS family must be 4, 6 or null");
}

function hintsValue(hints: uint32 | null): uint32 | null {
    if (hints === null) {
        return null;
    }
    const allowed = uint32(nodeADDRCONFIG()) | uint32(nodeV4MAPPED()) | uint32(nodeALL());
    if ((hints & ~allowed) !== 0) {
        throw new Error("ERR_INVALID_ARG_VALUE: The DNS hints must be ADDRCONFIG, V4MAPPED, ALL or a combination");
    }
    return hints;
}

function orderValue(order: string | null): string | null {
    if (order === null) {
        return null;
    }
    if (order === "verbatim" || order === "ipv4first" || order === "ipv6first") {
        return order;
    }
    throw new Error("ERR_INVALID_ARG_VALUE: The order must be verbatim, ipv4first or ipv6first");
}

export function getDefaultResultOrder(): string {
    return nodeGetDefaultResultOrder();
}

export function getServers(): string[] {
    return nodeGetServers();
}

export function lookup(hostname: string): Task<LookupAddress> {
    return lookup(hostname, new LookupOptions());
}

export function lookup(hostname: string, options: LookupOptions): Task<LookupAddress> {
    const family = familyValue(options.family);
    const hints = hintsValue(options.hints);
    const order = orderValue(options.order);
    const verbatim = options.verbatim;
    return lookupTask(hostname, family, hints, verbatim, order);
}

async function lookupTask(
    hostname: string,
    family: int32,
    hints: uint32 | null,
    verbatim: boolean | null,
    order: string | null
): Task<LookupAddress> {
    const found = await lookupOneNative(hostname, family, hints, verbatim, order);
    return toLookupAddress(found);
}

export function lookupAll(hostname: string): Task<LookupAddress[]> {
    return lookupAll(hostname, new LookupOptions());
}

export function lookupAll(hostname: string, options: LookupOptions): Task<LookupAddress[]> {
    const family = familyValue(options.family);
    const hints = hintsValue(options.hints);
    const order = orderValue(options.order);
    const verbatim = options.verbatim;
    return lookupAllTask(hostname, family, hints, verbatim, order);
}

async function lookupAllTask(
    hostname: string,
    family: int32,
    hints: uint32 | null,
    verbatim: boolean | null,
    order: string | null
): Task<LookupAddress[]> {
    const found = await lookupAllNative(hostname, family, hints, verbatim, order);
    return toLookupAddresses(found);
}

export async function lookupService(
    address: string,
    port: uint32
): Task<LookupServiceResult> {
    const found = await lookupServiceNative(address, port);
    return new LookupServiceResult(found.hostname, found.service);
}

export async function resolveCaa(hostname: string): Task<CaaRecord[]> {
    const records = await resolveCaaNative(hostname);
    return toCaaRecords(records);
}

export async function resolveNaptr(hostname: string): Task<NaptrRecord[]> {
    const records = await resolveNaptrNative(hostname);
    return toNaptrRecords(records);
}

export async function resolveTlsa(hostname: string): Task<TlsaRecord[]> {
    const records = await resolveTlsaNative(hostname);
    return toTlsaRecords(move(records));
}

export async function resolveSoa(hostname: string): Task<SoaRecord> {
    const record = await resolveSoaNative(hostname);
    return toSoaRecord(record);
}

export async function resolveAny(hostname: string): Task<AnyRecord[]> {
    const records = await resolveAnyNative(hostname);
    return toAnyRecords(records);
}

export async function resolve4(hostname: string): Task<string[]> {
    const records = await resolve4Native(hostname);
    return move(records);
}

export async function resolve6(hostname: string): Task<string[]> {
    const records = await resolve6Native(hostname);
    return move(records);
}

export async function resolveCname(hostname: string): Task<string[]> {
    const records = await resolveCnameNative(hostname);
    return move(records);
}

export async function resolveMx(hostname: string): Task<MxRecord[]> {
    const records = await resolveMxNative(hostname);
    return toMxRecords(records);
}

export async function resolveNs(hostname: string): Task<string[]> {
    const records = await resolveNsNative(hostname);
    return move(records);
}

export async function resolvePtr(hostname: string): Task<string[]> {
    const records = await resolvePtrNative(hostname);
    return move(records);
}

export async function resolveSrv(hostname: string): Task<SrvRecord[]> {
    const records = await resolveSrvNative(hostname);
    return toSrvRecords(records);
}

export async function resolveTxt(hostname: string): Task<string[][]> {
    const records = await resolveTxtNative(hostname);
    return move(records);
}

export async function reverse(ip: string): Task<string[]> {
    const names = await reverseNative(ip);
    return move(names);
}

export function setDefaultResultOrder(order: string): void {
    if (order === "ipv4first") {
        nodeSetDefaultResultOrder("ipv4first");
        return;
    }
    if (order === "ipv6first") {
        nodeSetDefaultResultOrder("ipv6first");
        return;
    }
    if (order === "verbatim") {
        nodeSetDefaultResultOrder("verbatim");
        return;
    }
    throw new Error("ERR_INVALID_ARG_VALUE: The order must be verbatim, ipv4first or ipv6first");
}

export function setServers(servers: string[]): void {
    setServersNative(servers);
}

function toAnyRecords(found: NodeAnyRecord[]): AnyRecord[] {
    let result: AnyRecord[] = [];
    for (const item of found) {
        const kind = anyRecordType(item);
        if (kind === "A") {
            const fields = readAnyARecord(item);
            result.add(new AnyARecord(fields.address, uint32(fields.ttl)));
        } else if (kind === "AAAA") {
            const fields = readAnyAaaaRecord(item);
            result.add(new AnyAaaaRecord(fields.address, uint32(fields.ttl)));
        } else if (kind === "CAA") {
            const fields = readAnyCaaRecord(item);
            result.add(
                new AnyCaaRecord(uint32(fields.critical), fields.tag, fields.value)
            );
        } else if (kind === "CNAME") {
            const fields = readAnyCnameRecord(item);
            result.add(new AnyCnameRecord(fields.value));
        } else if (kind === "MX") {
            const fields = readAnyMxRecord(item);
            result.add(new AnyMxRecord(fields.exchange, int32(fields.priority)));
        } else if (kind === "NAPTR") {
            const fields = readAnyNaptrRecord(item);
            result.add(
                new AnyNaptrRecord(
                    fields.flags,
                    fields.service,
                    fields.regexp,
                    fields.replacement,
                    uint32(fields.order),
                    uint32(fields.preference)
                )
            );
        } else if (kind === "NS") {
            const fields = readAnyNsRecord(item);
            result.add(new AnyNsRecord(fields.value));
        } else if (kind === "PTR") {
            const fields = readAnyPtrRecord(item);
            result.add(new AnyPtrRecord(fields.value));
        } else if (kind === "SOA") {
            const fields = readAnySoaRecord(item);
            result.add(
                new AnySoaRecord(
                    fields.nsname,
                    fields.hostmaster,
                    uint32(fields.serial),
                    uint32(fields.refresh),
                    uint32(fields.retry),
                    uint32(fields.expire),
                    uint32(fields.minttl)
                )
            );
        } else if (kind === "SRV") {
            const fields = readAnySrvRecord(item);
            result.add(
                new AnySrvRecord(
                    fields.name,
                    uint32(fields.port),
                    int32(fields.priority),
                    int32(fields.weight)
                )
            );
        } else if (kind === "TLSA") {
            const { certUsage, selector, match, data } = readAnyTlsaRecord(item);
            result.add(
                new AnyTlsaRecord(
                    uint32(certUsage),
                    uint32(selector),
                    uint32(match),
                    move(data)
                )
            );
        } else if (kind === "TXT") {
            const fields = readAnyTxtRecord(item);
            result.add(new AnyTxtRecord(fields.entries));
        }
    }
    return move(result);
}

function toCaaRecords(found: NodeCaaRecord[]): CaaRecord[] {
    let result: CaaRecord[] = [];
    for (const item of found) {
        const fields = readCaaRecord(item);
        result.add(new CaaRecord(uint32(fields.critical), fields.tag, fields.value));
    }
    return move(result);
}

function toLookupAddress(found: NodeLookupAddress): LookupAddress {
    return new LookupAddress(found.address, int32(found.family));
}

function toLookupAddresses(found: NodeLookupAddress[]): LookupAddress[] {
    let result: LookupAddress[] = [];
    for (const item of found) {
        result.add(new LookupAddress(item.address, int32(item.family)));
    }
    return move(result);
}

function toMxRecords(found: NodeMxRecord[]): MxRecord[] {
    let result: MxRecord[] = [];
    for (const item of found) {
        result.add(new MxRecord(int32(item.priority), item.exchange));
    }
    return move(result);
}

function toNaptrRecords(found: NodeNaptrRecord[]): NaptrRecord[] {
    let result: NaptrRecord[] = [];
    for (const item of found) {
        result.add(
            new NaptrRecord(
                item.flags,
                item.service,
                item.regexp,
                item.replacement,
                uint32(item.order),
                uint32(item.preference)
            )
        );
    }
    return move(result);
}

function toSoaRecord(item: NodeSoaRecord): SoaRecord {
    return new SoaRecord(
        item.nsname,
        item.hostmaster,
        uint32(item.serial),
        uint32(item.refresh),
        uint32(item.retry),
        uint32(item.expire),
        uint32(item.minttl)
    );
}

function toSrvRecords(found: NodeSrvRecord[]): SrvRecord[] {
    let result: SrvRecord[] = [];
    for (const item of found) {
        result.add(
            new SrvRecord(item.name, uint32(item.port), int32(item.priority), int32(item.weight))
        );
    }
    return move(result);
}

function toTlsaRecords(found: owned<TlsaFields[]>): TlsaRecord[] {
    let result: TlsaRecord[] = [];
    while (true) {
        const item = found.pop();
        if (item === null) {
            break;
        }
        const { certUsage, selector, match, data } = move(item);
        result.add(
            new TlsaRecord(uint32(certUsage), uint32(selector), uint32(match), move(data))
        );
    }
    let first: uint32 = 0;
    if (result.count > 1) {
        let last: uint32 = result.count - 1;
        while (first < last) {
            result.exchange(first, last);
            first += 1;
            last -= 1;
        }
    }
    return move(result);
}
