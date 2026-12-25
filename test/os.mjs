// A live Node control on the same host as the installed client.
import { constants, freemem, totalmem, uptime, loadavg } from "node:os";

export function osCase() {
    const source = `import { constants, freemem, totalmem, uptime, loadavg } from "node:os";
import { stdout } from "node:process";

function write(entries: Map<string, int32>): void {
    for (const entry of entries) stdout().write(entry.key + " " + \`\${entry.value}\` + "\\n");
}

export function main(): void {
    const tables = constants();
    write(tables.signals);
    write(tables.errno);
    write(tables.priority);
    const loads = loadavg();
    stdout().write(\`\${totalmem()} \${freemem()} \${uptime()} \${loads[0]} \${loads[1]} \${loads[2]}\\n\`);
}
`;
    const entries = [constants.signals, constants.errno, constants.priority]
        .flatMap(table => Object.entries(table).map(([key, value]) => `${key} ${value}\n`)).join("");
    const total = totalmem();
    const before = [total, freemem(), uptime(), ...loadavg()];
    return { source, expected: entries, compare(output) {
        if (!output.startsWith(entries)) return "OS constants differ in names, values or order";
        const readings = output.slice(entries.length).trim().split(" ").map(Number);
        const after = [total, freemem(), uptime(), ...loadavg()];
        // The process can run between different load samples, and the build can free memory.
        const tolerance = [0, Math.max(2 ** 28, total / 20), 0.1, 2, 1, 1];
        if (readings.length !== before.length) return "Missing OS readings";
        for (const [i, value] of readings.entries()) {
            const low = Math.min(before[i], after[i]) - tolerance[i];
            const high = Math.max(before[i], after[i]) + tolerance[i];
            if (!(value >= 0 && value >= low && value <= high)) return `OS value ${i} is ${value} outside [${low}, ${high}]`;
        }
        return null;
    } };
}
