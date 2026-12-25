export class ParseArgsOption implements ImplicitlyCopyable {
    type: string;
    short: string | null;
    multiple: boolean | null;
    default: string | null;

    constructor(type: string) {
        this.type = type;
        this.short = null;
        this.multiple = null;
        this.default = null;
    }
}

export class ParseArgsOptionsConfig {
    readonly options: Map<string, ParseArgsOption>;
    allowPositionals: boolean | null;
    strict: boolean | null;

    constructor(options: Map<string, ParseArgsOption>) {
        let copied = new Map<string, ParseArgsOption>();
        for (const entry of options) {
            copied.set(entry.key, entry.value);
        }
        this.options = move(copied);
        this.allowPositionals = null;
        this.strict = null;
    }
}

export class ParseArgsResult {
    readonly values: Map<string, string[]>;
    readonly positionals: string[];

    constructor(values: owned<Map<string, string[]>>, positionals: owned<string[]>) {
        this.values = move(values);
        this.positionals = move(positionals);
    }

    get(name: string): string | null {
        const items = this.values.get(name);
        if (items === null || items.count === 0) {
            return null;
        }
        return items[0];
    }

    getAll(name: string): string[] {
        let result: string[] = [];
        const items = this.values.get(name);
        if (items !== null) {
            for (const item of items) {
                result.add(item);
            }
        }
        return move(result);
    }
}

export function parseArgs(config: ParseArgsOptionsConfig, args: Slice<string>): ParseArgsResult {
    let byShort = new Map<string, string>();
    for (const entry of config.options) {
        const option = entry.value;
        const type = option.type;
        if (type !== "string" && type !== "boolean") {
            throw new Error("ERR_INVALID_ARG_VALUE: Each option type must be \"string\" or \"boolean\"");
        }
        const name = entry.key;
        const short = option.short;
        if (short !== null) {
            if (!isSingleCharacter(short)) {
                throw new Error("ERR_INVALID_ARG_VALUE: A short option name must be one character");
            }
            if (byShort.has(short)) {
                throw new Error("ERR_INVALID_ARG_VALUE: The short option is already used: " + short);
            }
            byShort.set(short, name);
        }
    }

    const strict = config.strict ?? true;
    const allowPositionals = config.allowPositionals ?? !strict;
    let values = new Map<string, string[]>();
    let positionals: string[] = [];
    let optionsEnded = false;
    let i: uint32 = 0;
    while (i < args.count) {
        const arg = args[i];
        if (optionsEnded) {
            addPositional(positionals, arg, allowPositionals);
            i += 1;
            continue;
        }
        if (arg === "--") {
            optionsEnded = true;
            i += 1;
            continue;
        }
        if (arg === "-" || !arg.startsWith("-")) {
            addPositional(positionals, arg, allowPositionals);
            i += 1;
            continue;
        }
        if (arg.startsWith("--")) {
            const firstDash = nextPosition(arg, arg.start);
            const nameStart = nextPosition(arg, firstDash);
            const equals = arg.find("=", nameStart);
            let name: string;
            let hasInline = false;
            let inlineValue = "";
            if (equals !== null) {
                const valueStart = nextPosition(arg, equals);
                name = arg.slice(nameStart, equals);
                hasInline = true;
                inlineValue = arg.slice(valueStart, arg.end);
            } else {
                name = arg.slice(nameStart, arg.end);
            }
            if (!config.options.has(name)) {
                if (strict) {
                    throw new Error("ERR_PARSE_ARGS_UNKNOWN_OPTION: Unknown option '--" + name + "'");
                }
                if (hasInline) {
                    recordValue(values, name, inlineValue, false);
                } else {
                    recordValue(values, name, "true", false);
                }
                i += 1;
                continue;
            }
            const option = config.options[name];
            const multiple = option.multiple ?? false;
            if (option.type === "boolean") {
                if (hasInline) {
                    if (strict) {
                        throw new Error("ERR_PARSE_ARGS_INVALID_OPTION_VALUE: Option '--" + name + "' does not take an argument");
                    }
                    recordValue(values, name, inlineValue, multiple);
                } else {
                    recordValue(values, name, "true", multiple);
                }
                i += 1;
                continue;
            }
            let value: string;
            if (hasInline) {
                value = inlineValue;
            } else {
                value = followingValue(args, i, strict, "--" + name);
                if (i + 1 < args.count) i += 1;
            }
            recordValue(values, name, value, multiple);
            i += 1;
            continue;
        }

        let pos = nextPosition(arg, arg.start);
        let groupDone = false;
        while (pos < arg.end && !groupDone) {
            const after = pos.next();
            if (after === null) {
                break;
            }
            const ch = arg.slice(pos, after);
            const shortName = byShort.get(ch);
            if (shortName === null) {
                if (strict) {
                    throw new Error("ERR_PARSE_ARGS_UNKNOWN_OPTION: Unknown option '-" + ch + "'");
                }
                recordValue(values, ch, "true", false);
                pos = move(after);
                continue;
            }
            const option = config.options[shortName];
            const multiple = option.multiple ?? false;
            if (option.type === "string") {
                let value: string;
                if (after < arg.end) {
                    value = arg.slice(after, arg.end);
                } else {
                    value = followingValue(args, i, strict, "-" + ch);
                    if (i + 1 < args.count) i += 1;
                }
                recordValue(values, shortName, value, multiple);
                groupDone = true;
            } else {
                recordValue(values, shortName, "true", multiple);
                pos = move(after);
            }
        }
        i += 1;
    }

    for (const entry of config.options) {
        const name = entry.key;
        if (!values.has(name)) {
            const option = entry.value;
            const fallback = option.default;
            if (fallback !== null) {
                let items: string[] = [];
                items.add(fallback);
                values.set(name, move(items));
            }
        }
    }
    return new ParseArgsResult(move(values), move(positionals));
}

function followingValue(args: Slice<string>, index: uint32, strict: boolean, flag: string): string {
    if (index + 1 >= args.count) {
        if (!strict) return "true";
        throw new Error("ERR_PARSE_ARGS_INVALID_OPTION_VALUE: Missing argument for " + flag);
    }
    const value = args[index + 1];
    if (strict && value.startsWith("-") && value !== "-") {
        throw new Error("ERR_PARSE_ARGS_INVALID_OPTION_VALUE: Ambiguous argument for " + flag);
    }
    return value;
}

function addPositional(positionals: mut<string[]>, arg: string, allowPositionals: boolean): void {
    if (!allowPositionals) {
        throw new Error("ERR_PARSE_ARGS_UNEXPECTED_POSITIONAL: Unexpected argument '" + arg + "' found");
    }
    positionals.add(arg);
}


function isSingleCharacter(text: string): boolean {
    return text.characterCount === 1;
}

function nextPosition(text: string, at: Position): Position {
    const next = at.next();
    if (next === null) {
        return text.end;
    }
    return move(next);
}

function recordValue(
    values: mut<Map<string, string[]>>,
    name: string,
    text: string,
    multiple: boolean
): void {
    if (multiple && values.has(name)) {
        values[name].add(text);
    } else {
        const items: string[] = [text];
        values.set(name, move(items));
    }
}
