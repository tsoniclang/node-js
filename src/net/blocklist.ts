import { SocketAddress } from "./addresses";
import { IpAddress, inRange, inSubnet, ipCompare, parseAddress } from "./ip";

class BlockRule {
    readonly kind: int32;
    readonly family: int32;
    readonly first: IpAddress;
    readonly second: IpAddress | null;
    readonly prefix: int32;

    constructor(kind: int32, family: int32, first: IpAddress, second: IpAddress | null, prefix: int32) {
        this.kind = kind;
        this.family = family;
        this.first = first;
        this.second = second;
        this.prefix = prefix;
    }
}

function familyOfType(type: string): int32 {
    if (type === "ipv4") {
        return 4;
    }
    if (type === "ipv6") {
        return 6;
    }
    throw new Error("ERR_INVALID_ARG_VALUE: The type must be ipv4 or ipv6");
}

function familyName(family: int32): string {
    return family === 4 ? "IPv4" : "IPv6";
}

function parseForFamily(address: string, family: int32): IpAddress | null {
    const parsed = parseAddress(address);
    if (parsed === null || parsed.family !== family) {
        return null;
    }
    return move(parsed);
}

function requireAddress(address: string, family: int32): IpAddress {
    const parsed = parseForFamily(address, family);
    if (parsed === null) {
        throw new Error(`ERR_INVALID_ARG_VALUE: The address must be a valid ${familyName(family)} address`);
    }
    return move(parsed);
}

export class BlockList {
    private ruleList: BlockRule[];
    private textList: string[];

    constructor() {
        let rules: BlockRule[] = [];
        let texts: string[] = [];
        this.ruleList = move(rules);
        this.textList = move(texts);
    }

    addAddress(this: mut<BlockList>, address: string): void {
        this.addAddress(address, "ipv4");
    }

    addAddress(this: mut<BlockList>, address: string, type: string): void {
        const family = familyOfType(type);
        const parsed = requireAddress(address, family);
        this.ruleList.add(new BlockRule(0, family, parsed, null, 0));
        this.textList.add(`Address: ${familyName(family)} ${address}`);
    }

    addSubnet(this: mut<BlockList>, network: string, prefixLength: int32): void {
        this.addSubnet(network, prefixLength, "ipv4");
    }

    addSubnet(this: mut<BlockList>, network: string, prefixLength: int32, type: string): void {
        const family = familyOfType(type);
        if (family === 4) {
            if (prefixLength < 0 || prefixLength > 32) {
                throw new Error("ERR_OUT_OF_RANGE: The IPv4 prefix length must be between 0 and 32");
            }
        } else if (prefixLength < 0 || prefixLength > 128) {
            throw new Error("ERR_OUT_OF_RANGE: The IPv6 prefix length must be between 0 and 128");
        }
        const parsed = requireAddress(network, family);
        this.ruleList.add(new BlockRule(2, family, parsed, null, prefixLength));
        this.textList.add(`Subnet: ${familyName(family)} ${network}/${prefixLength}`);
    }

    addRange(this: mut<BlockList>, start: string, end: string): void {
        this.addRange(start, end, "ipv4");
    }

    addRange(this: mut<BlockList>, start: string, end: string, type: string): void {
        const family = familyOfType(type);
        const parsedStart = requireAddress(start, family);
        const parsedEnd = requireAddress(end, family);
        if (ipCompare(parsedStart, parsedEnd) > 0) {
            throw new Error("ERR_INVALID_ARG_VALUE: The range start must not be greater than the end");
        }
        this.ruleList.add(new BlockRule(1, family, parsedStart, parsedEnd, 0));
        this.textList.add(`Range: ${familyName(family)} ${start}-${end}`);
    }

    check(address: string): boolean {
        return this.check(address, "ipv4");
    }

    check(address: string, type: string): boolean {
        const family = familyOfType(type);
        const parsed = parseForFamily(address, family);
        if (parsed === null) {
            return false;
        }
        return this.matches(parsed, family);
    }

    check(address: SocketAddress): boolean {
        let family: int32 = 0;
        if (address.family === "ipv4") {
            family = 4;
        } else if (address.family === "ipv6") {
            family = 6;
        } else {
            return false;
        }
        const parsed = parseForFamily(address.address, family);
        if (parsed === null) {
            return false;
        }
        return this.matches(parsed, family);
    }

    check(address: SocketAddress, type: string): boolean {
        const family = familyOfType(type);
        const parsed = parseForFamily(address.address, family);
        if (parsed === null) {
            return false;
        }
        return this.matches(parsed, family);
    }

    rules(): string[] {
        let copyList: string[] = [];
        for (const line of this.textList) {
            copyList.add(line);
        }
        return move(copyList);
    }

    private matches(input: IpAddress, family: int32): boolean {
        // Only ::ffff:0:0/96 has an equivalent four-byte address.
        let other: IpAddress | null = null;
        if (family === 4) {
            other = new IpAddress(6, 0, 0, 65535, input.w0);
        } else if (input.w0 === 0 && input.w1 === 0 && input.w2 === 65535) {
            other = new IpAddress(4, input.w3, 0, 0, 0);
        }
        for (const rule of this.ruleList) {
            let address = input;
            if (rule.family !== family) {
                if (other === null) continue;
                address = other;
            }
            if (rule.kind === 0) {
                if (ipCompare(address, rule.first) === 0) {
                    return true;
                }
            } else if (rule.kind === 1) {
                const end = rule.second;
                if (end !== null && inRange(address, rule.first, end)) {
                    return true;
                }
            } else {
                if (inSubnet(address, rule.first, rule.prefix)) {
                    return true;
                }
            }
        }
        return false;
    }
}
