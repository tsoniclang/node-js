export function readEnvironment(name) {
    return Object.hasOwn(process.env, name) ? process.env[name] : null;
}

export function writeOut(text) {
    process.stdout.write(text);
}

export function writeError(text) {
    process.stderr.write(text);
}
