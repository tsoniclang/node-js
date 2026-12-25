export class IpAddress implements ImplicitlyCopyable {
    readonly family: int32;
    readonly w0: uint32;
    readonly w1: uint32;
    readonly w2: uint32;
    readonly w3: uint32;

    constructor(family: int32, w0: uint32, w1: uint32, w2: uint32, w3: uint32) {
        this.family = family;
        this.w0 = w0;
        this.w1 = w1;
        this.w2 = w2;
        this.w3 = w3;
    }
}

export function isIPv4(input: string): boolean {
    return parseIPv4(input) !== null;
}

export function isIPv6(input: string): boolean {
    return parseIPv6(input) !== null;
}

export function isIP(input: string): int32 {
    if (parseIPv4(input) !== null) {
        return 4;
    }
    if (parseIPv6(input) !== null) {
        return 6;
    }
    return 0;
}

export function parseIPv4(text: string): uint32 | null {
    const parts = text.split(".");
    if (parts.count !== 4) {
        return null;
    }
    let value: uint32 = 0;
    for (const part of parts) {
        if (part.isEmpty) {
            return null;
        }
        if (part.characterCount > 3) {
            return null;
        }
        if (part.characterCount > 1 && part.startsWith("0")) {
            return null;
        }
        for (const code of part) {
            if (code < 48 || code > 57) {
                return null;
            }
        }
        const octet = uint32.parse(part);
        if (octet === null || octet > 255) {
            return null;
        }
        value = (value << 8) | octet;
    }
    return value;
}

function parseHexGroup(part: string): uint32 | null {
    if (part.isEmpty || part.characterCount > 4) {
        return null;
    }
    let value: uint32 = 0;
    for (const code of part) {
        let digit: uint32 = 0;
        if (code >= 48 && code <= 57) {
            digit = code - 48;
        } else if (code >= 65 && code <= 70) {
            digit = code - 55;
        } else if (code >= 97 && code <= 102) {
            digit = code - 87;
        } else {
            return null;
        }
        value = (value << 4) | digit;
    }
    return value;
}

function parseIPv6Groups(text: string, allowIPv4: boolean): uint32[] | null {
    let groups: uint32[] = [];
    if (text.isEmpty) {
        return move(groups);
    }
    const parts = text.split(":");
    let index: uint32 = 0;
    while (index < parts.count) {
        const part = parts[index];
        if (part.isEmpty) {
            return null;
        }
        if (part.contains(".")) {
            if (!allowIPv4 || index !== parts.count - 1) {
                return null;
            }
            const v4 = parseIPv4(part);
            if (v4 === null) {
                return null;
            }
            groups.add(v4 >> 16);
            groups.add(v4 & 65535);
        } else {
            const group = parseHexGroup(part);
            if (group === null) {
                return null;
            }
            groups.add(group);
        }
        index += 1;
    }
    return move(groups);
}

function packIPv6(groups: uint32[]): IpAddress {
    const w0 = (groups[0] << 16) | groups[1];
    const w1 = (groups[2] << 16) | groups[3];
    const w2 = (groups[4] << 16) | groups[5];
    const w3 = (groups[6] << 16) | groups[7];
    return new IpAddress(6, w0, w1, w2, w3);
}

export function parseIPv6(text: string): IpAddress | null {
    let body = text;
    const zoneParts = body.split("%");
    if (zoneParts.count === 2) {
        const zone = zoneParts[1];
        if (zone.isEmpty) return null;
        for (const code of zone) {
            if (code === 45 || code === 46 || code === 58) continue;
            if (code >= 48 && code <= 57) continue;
            if (code >= 65 && code <= 90) continue;
            if (code >= 97 && code <= 122) continue;
            return null;
        }
        body = zoneParts[0];
    } else if (zoneParts.count > 2) {
        return null;
    }
    if (body.isEmpty) {
        return null;
    }
    const halves = body.split("::");
    if (halves.count > 2) {
        return null;
    }
    if (halves.count === 1) {
        const only = parseIPv6Groups(halves[0], true);
        if (only === null || only.count !== 8) {
            return null;
        }
        return packIPv6(only);
    }
    const left = parseIPv6Groups(halves[0], false);
    if (left === null) {
        return null;
    }
    const right = parseIPv6Groups(halves[1], true);
    if (right === null) {
        return null;
    }
    const explicit = left.count + right.count;
    if (explicit > 7) {
        return null;
    }
    let all: uint32[] = [];
    for (const group of left) {
        all.add(group);
    }
    let zeros: uint32 = 8 - explicit;
    while (zeros > 0) {
        all.add(0);
        zeros -= 1;
    }
    for (const group of right) {
        all.add(group);
    }
    return packIPv6(all);
}

function hexGroup(group: uint32): string {
    if (group === 0) return "0";
    let value = group;
    let text = "";
    while (value !== 0) {
        const digit = value & 15;
        text = (string.fromCode(digit < 10 ? 48 + digit : 87 + digit) ?? "") + text;
        value = value >> 4;
    }
    return text;
}

export function formatIPv6(address: IpAddress): string {
    const a = address.w0;
    const b = address.w1;
    const c = address.w2;
    const d = address.w3;
    // Node prints a dotted tail for IPv4-mapped addresses and for exactly six leading zero groups.
    if (a === 0 && b === 0 && (c === 65535 || (c === 0 && d > 65535))) {
        const prefix = c === 65535 ? "::ffff:" : "::";
        return prefix + `${d >> 24}.${(d >> 16) & 255}.${(d >> 8) & 255}.${d & 255}`;
    }
    const words: uint32[] = [a >> 16, a & 65535, b >> 16, b & 65535, c >> 16, c & 65535, d >> 16, d & 65535];
    // Compress the first longest run of at least two zeros.
    let start: uint32 = 8;
    let longest: uint32 = 1;
    let run: uint32 = 0;
    for (let i: uint32 = 0; i < 8; i += 1) {
        run = words[i] === 0 ? run + 1 : 0;
        if (run > longest) {
            longest = run;
            start = i + 1 - run;
        }
    }
    let text = "";
    for (let i: uint32 = 0; i < 8; i += 1) {
        if (i === start) {
            text += "::";
            i += longest - 1;
        } else {
            if (i !== 0 && i !== start + longest) text += ":";
            text += hexGroup(words[i]);
        }
    }
    return text;
}

export function parseAddress(text: string): IpAddress | null {
    const v4 = parseIPv4(text);
    if (v4 !== null) {
        return new IpAddress(4, v4, 0, 0, 0);
    }
    return parseIPv6(text);
}

function wordMatches(left: uint32, right: uint32, bits: uint32): boolean {
    if (bits === 0) {
        return true;
    }
    if (bits >= 32) {
        return left === right;
    }
    const shift: uint32 = 32 - bits;
    return (left >> shift) === (right >> shift);
}

export function inSubnet(address: IpAddress, network: IpAddress, prefix: int32): boolean {
    if (address.family !== network.family || prefix < 0) {
        return false;
    }
    if (address.family === 4) {
        if (prefix > 32) {
            return false;
        }
        return wordMatches(address.w0, network.w0, uint32(prefix));
    }
    if (prefix > 128) {
        return false;
    }
    let remaining: uint32 = uint32(prefix);
    if (remaining <= 32) {
        return wordMatches(address.w0, network.w0, remaining);
    }
    if (!wordMatches(address.w0, network.w0, 32)) {
        return false;
    }
    remaining -= 32;
    if (remaining <= 32) {
        return wordMatches(address.w1, network.w1, remaining);
    }
    if (!wordMatches(address.w1, network.w1, 32)) {
        return false;
    }
    remaining -= 32;
    if (remaining <= 32) {
        return wordMatches(address.w2, network.w2, remaining);
    }
    if (!wordMatches(address.w2, network.w2, 32)) {
        return false;
    }
    remaining -= 32;
    return wordMatches(address.w3, network.w3, remaining);
}

function compareWords(a0: uint32, a1: uint32, a2: uint32, a3: uint32, b0: uint32, b1: uint32, b2: uint32, b3: uint32): int32 {
    if (a0 !== b0) {
        return a0 < b0 ? -1 : 1;
    }
    if (a1 !== b1) {
        return a1 < b1 ? -1 : 1;
    }
    if (a2 !== b2) {
        return a2 < b2 ? -1 : 1;
    }
    if (a3 !== b3) {
        return a3 < b3 ? -1 : 1;
    }
    return 0;
}

export function ipCompare(left: IpAddress, right: IpAddress): int32 {
    if (left.family !== right.family) {
        return left.family < right.family ? -1 : 1;
    }
    return compareWords(left.w0, left.w1, left.w2, left.w3, right.w0, right.w1, right.w2, right.w3);
}

export function inRange(address: IpAddress, start: IpAddress, end: IpAddress): boolean {
    if (address.family !== start.family || address.family !== end.family) {
        return false;
    }
    return ipCompare(address, start) >= 0 && ipCompare(address, end) <= 0;
}
