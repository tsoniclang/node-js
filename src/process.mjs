export function readEnvironment(name) {
    return process.env[name] ?? null;
}

export function writeOut(text) {
    process.stdout.write(text);
}

export function writeError(text) {
    process.stderr.write(text);
}
