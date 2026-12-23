export function readEnvironment(name) {
    return process.env[name] ?? null;
}

export function readExitCode() {
    if (typeof process.exitCode === "number") {
        return process.exitCode;
    }
    return null;
}

export function writeExitCode(code) {
    process.exitCode = code;
}

export function writeOut(text) {
    process.stdout.write(text);
}

export function writeError(text) {
    process.stderr.write(text);
}
