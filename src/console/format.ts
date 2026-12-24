import {
    FormatOptions,
    formatParts,
    formatWithOptionsParts,
    inspectTextValue
} from "../util/format";

export function formatConsoleParts(template: string, parts: Slice<string>, colors: boolean): string {
    if (!colors) {
        return formatParts(template, parts);
    }
    let options = new FormatOptions();
    options.colors = true;
    return formatWithOptionsParts(options, template, parts);
}

export function inspectConsoleText(value: string, colors: boolean): string {
    let options = new FormatOptions();
    options.colors = colors;
    return inspectTextValue(value, options);
}

export function indentConsoleText(text: string, indent: uint32): string {
    if (indent === 0) {
        return text;
    }
    let pieces: string[] = [];
    for (let i: uint32 = 0; i < indent; i += 1) {
        pieces.add("  ");
    }
    const prefix = pieces.join("");
    return prefix + text.split("\n").join("\n" + prefix);
}

export function formatConsoleMilliseconds(value: float64): string {
    let total: int64 = 0;
    if (value > 0.0) {
        total = int64(value * 1000.0 + 0.5);
    }
    const whole = total / int64(1000);
    const fractionValue = total % int64(1000);
    let fraction = `${fractionValue}`;
    if (fractionValue < int64(10)) {
        fraction = "00" + fraction;
    } else if (fractionValue < int64(100)) {
        fraction = "0" + fraction;
    }
    return `${whole}.${fraction}ms`;
}
