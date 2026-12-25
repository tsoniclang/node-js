import { SocketAddress } from "./addresses";
import { IpAddress, formatIPv6, inRange, inSubnet, ipCompare, parseAddress } from "./ip";

class BlockRule {
    readonly kind: int32;
    readonly first: IpAddress;
    readonly second: IpAddress | null;
    readonly prefix: int32;

    constructor(kind: int32, first: IpAddress, second: IpAddress | null, prefix: int32) {
        this.kind = kind;
        this.first = first;
        this.second = second;
        this.prefix = prefix;
    }
}

function familyOfType(type: string): int32 {
    const kind = type.lower();
    if (kind === "ipv4") {
        return 4;
    }
    if (kind === "ipv6") {
        return 6;
    }
    return 0;
}

function addressText(text: string, parsed: IpAddress): string {
    return parsed.family === 4 ? text : formatIPv6(parsed);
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
    if (family === 0) throw new Error("ERR_INVALID_ARG_VALUE: The type must be ipv4 or ipv6");
    const parsed = parseForFamily(address, family);
    if (parsed === null) {
        throw new Error("ERR_INVALID_ADDRESS: Invalid socket address");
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
        this.ruleList.add(new BlockRule(0, parsed, null, 0));
        this.textList.add(`Address: ${familyName(family)} ${addressText(address, parsed)}`);
    }

    addSubnet(this: mut<BlockList>, network: string, prefixLength: int32): void {
        this.addSubnet(network, prefixLength, "ipv4");
    }

    addSubnet(this: mut<BlockList>, network: string, prefixLength: int32, type: string): void {
        const family = familyOfType(type);
        const parsed = requireAddress(network, family);
        if (family === 4) {
            if (prefixLength < 0 || prefixLength > 32) {
                throw new Error("ERR_OUT_OF_RANGE: The IPv4 prefix length must be between 0 and 32");
            }
        } else if (prefixLength < 0 || prefixLength > 128) {
            throw new Error("ERR_OUT_OF_RANGE: The IPv6 prefix length must be between 0 and 128");
        }
        this.ruleList.add(new BlockRule(2, parsed, null, prefixLength));
        this.textList.add(`Subnet: ${familyName(family)} ${addressText(network, parsed)}/${prefixLength}`);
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
        this.ruleList.add(new BlockRule(1, parsedStart, parsedEnd, 0));
        this.textList.add(`Range: ${familyName(family)} ${addressText(start, parsedStart)}-${addressText(end, parsedEnd)}`);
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
        return this.matches(parsed);
    }

    check(address: SocketAddress): boolean {
        return this.check(address.address, address.family);
    }

    check(address: SocketAddress, type: string): boolean {
        return this.check(address);
    }

    rules(): string[] {
        let copyList: string[] = [];
        for (const line of this.textList) {
            copyList.add(line);
        }
        return move(copyList);
    }

    private matches(input: IpAddress): boolean {
        const family = input.family;
        // Only ::ffff:0:0/96 has an equivalent four-byte address.
        let other: IpAddress | null = null;
        if (family === 4) {
            other = new IpAddress(6, 0, 0, 65535, input.w0);
        } else if (input.w0 === 0 && input.w1 === 0 && input.w2 === 65535) {
            other = new IpAddress(4, input.w3, 0, 0, 0);
        }
        for (const rule of this.ruleList) {
            let address = input;
            if (rule.first.family !== family) {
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
