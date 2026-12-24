export class FormatOptions {
    colors: boolean | null;
    depth: int32 | null;
    showHidden: boolean | null;
    compact: boolean | null;
    breakLength: int32 | null;
    maxArrayLength: int32 | null;
    maxStringLength: int32 | null;
    sorted: boolean | null;
    getters: boolean | null;
    numericSeparator: boolean | null;

    constructor() {
        this.colors = null;
        this.depth = null;
        this.showHidden = null;
        this.compact = null;
        this.breakLength = null;
        this.maxArrayLength = null;
        this.maxStringLength = null;
        this.sorted = null;
        this.getters = null;
        this.numericSeparator = null;
    }
}

type ResolvedOptions = {
    colors: boolean | null,
    depth: int32 | null,
    showHidden: boolean | null,
    compact: boolean | null,
    breakLength: int32 | null,
    maxArrayLength: int32 | null,
    maxStringLength: int32 | null,
    sorted: boolean | null,
    getters: boolean | null,
    numericSeparator: boolean | null
};

declare function inspectText(value: string, options: ResolvedOptions): string;
declare function inspectBytes(value: Slice<uint8>, options: ResolvedOptions): string;
declare function inspectNumbers(value: Slice<float64>, options: ResolvedOptions): string;
declare function inspectNumber(value: float64, separator: boolean): string;
declare function decimal(text: string): float64;
declare function integerPrefix(text: string): float64;
declare function floatingPrefix(text: string): float64;

function resolveOptions(options: FormatOptions): ResolvedOptions {
    validateFormatOptions(options);
    return {
        colors: options.colors,
        depth: options.depth,
        showHidden: options.showHidden,
        compact: options.compact,
        breakLength: options.breakLength,
        maxArrayLength: options.maxArrayLength,
        maxStringLength: options.maxStringLength,
        sorted: options.sorted,
        getters: options.getters,
        numericSeparator: options.numericSeparator
    };
}

function validateFormatOptions(options: FormatOptions): void {
    const depth = options.depth;
    if (depth !== null && depth < -1) {
        throw new Error("ERR_OUT_OF_RANGE: The value of \"depth\" is out of range. It must be >= -1");
    }
    const breakLength = options.breakLength;
    if (breakLength !== null && breakLength < 1) {
        throw new Error("ERR_OUT_OF_RANGE: The value of \"breakLength\" is out of range. It must be >= 1");
    }
}

export function formatParts(template: string, parts: Slice<string>): string {
    return formatWithOptionsParts(new FormatOptions(), template, parts);
}

export function formatWithOptionsParts(
    options: FormatOptions,
    template: string,
    parts: Slice<string>
): string {
    const resolved = resolveOptions(options);
    if (parts.count === 0) {
        return template;
    }
    let out: string[] = [];
    const end = template.end;
    let pos: Position = template.start;
    let literalStart: Position = template.start;
    let argIndex: uint32 = 0;
    while (pos < end) {
        const code = pos.code ?? 0;
        if (code === 37) {
            const next = pos.next();
            if (next !== null) {
                const spec = next.code ?? 0;
                if (spec === 37) {
                    if (literalStart < pos) {
                        out.add(template.slice(literalStart, pos));
                    }
                    out.add("%");
                    pos = afterPosition(template, next);
                    literalStart = pos;
                    continue;
                }
                if (isPlaceholder(spec) && argIndex < parts.count) {
                    if (literalStart < pos) {
                        out.add(template.slice(literalStart, pos));
                    }
                    out.add(formatPart(resolved, spec, parts[argIndex]));
                    argIndex += 1;
                    pos = afterPosition(template, next);
                    literalStart = pos;
                    continue;
                }
            }
        }
        pos = afterPosition(template, pos);
    }
    if (literalStart < end) {
        out.add(template.slice(literalStart, end));
    }
    while (argIndex < parts.count) {
        out.add(" ");
        out.add(parts[argIndex]);
        argIndex += 1;
    }
    return out.join("");
}

export function inspectTextValue(value: string, options: FormatOptions): string {
    return inspectText(value, resolveOptions(options));
}

export function inspectBytesValue(value: Slice<uint8>, options: FormatOptions): string {
    return inspectBytes(value, resolveOptions(options));
}

export function inspectNumbersValue(value: Slice<float64>, options: FormatOptions): string {
    return inspectNumbers(value, resolveOptions(options));
}

function afterPosition(text: string, at: Position): Position {
    const next = at.next();
    if (next === null) {
        return text.end;
    }
    return move(next);
}

function formatPart(resolved: ResolvedOptions, spec: uint32, part: string): string {
    if (spec === 115) {
        return part;
    }
    if (spec === 100 || spec === 102 || spec === 105) {
        const value = spec === 100 ? decimal(part) : spec === 105 ? integerPrefix(part) : floatingPrefix(part);
        return inspectNumber(value, resolved.numericSeparator ?? false);
    }
    return inspectText(part, resolved);
}

function isPlaceholder(code: uint32): boolean {
    return code === 115 || code === 100 || code === 105 || code === 102 || code === 111 || code === 79;
}
