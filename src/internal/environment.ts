export type EnvironmentEntry = { name: string, value: string };

// Null means inherit. An empty map starts a process with an empty environment.
export function environmentSnapshot(env: Map<string, string> | null): EnvironmentEntry[] | null {
    if (env === null) return null;
    let entries: EnvironmentEntry[] = [];
    entries.reserve(env.count);
    for (const entry of env) {
        entries.add({ name: entry.key, value: entry.value });
    }
    return move(entries);
}
