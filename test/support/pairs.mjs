import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";
import { library, prepare } from "./prepare.mjs";
import { server } from "./exchange.mjs";

const groups = {
    node: ["whole", "stream", "walk", "buffer", "url", "path", "hash", "hmac", "gzip", "events"],
    http: ["small", "large"],
    web: ["encode", "decode", "intl"],
    memory: ["unfilled", "fixed", "words", "zeroed"],
    pointers: ["arena"],
    json: ["parseClass", "writeClass", "parseList", "writeList"],
};

function command(pair, hand, name) {
    if (pair.target === "mojo") return [join(pair.folder, hand ? "hand" : "app"), name];
    if (!hand) return [process.execPath, "out/js/start.mjs"];
    const file = join(library(pair.group, "js"), "test/cost", pair.group + ".mjs");
    return pair.group === "http" ? [process.execPath, file] : [process.execPath, import.meta.filename, "hand", file];
}

async function participant(pair, hand, name) {
    const [program, ...args] = command(pair, hand, name);
    const child = spawn(program, args, {
        cwd: pair.folder, env: { ...process.env, CASE: name }, stdio: ["pipe", "pipe", "inherit"], timeout: 120_000,
    });
    const ended = new Promise((resolve, reject) => {
        child.once("error", reject);
        child.once("exit", (code, signal) => resolve({ code, signal }));
    });
    const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
    const receive = async () => {
        const result = await lines.next();
        assert(!result.done, "Premature end from " + program);
        return result.value;
    };
    const close = async () => {
        child.stdin.end();
        assert.deepEqual(await ended, { code: 0, signal: null });
    };
    if (pair.group === "http") return server(Number(await receive()), close);
    return {
        close,
        async sample() {
            child.stdin.write("x");
            const line = await receive();
            assert.match(line, /^[0-9]+ [0-9]+$/);
            const [ns, result] = line.split(" ").map(Number);
            assert(ns > 0);
            return { ns, result };
        },
    };
}

function median(ns) {
    return ns.toSorted((a, b) => a - b)[3] / 1e6;
}

async function measure(pair, name) {
    const a = await participant(pair, false, name);
    const b = await participant(pair, true, name);
    const samples = [[], []];
    try {
        for (let round = -2; round < 7; round++) {
            const order = round % 2 === 0 ? [a, b] : [b, a];
            const first = await order[0].sample(name);
            const second = await order[1].sample(name);
            assert.equal(first.result, second.result, name);
            if (name === "whole" || name === "stream") {
                const source = readFileSync(join(pair.folder, "data"));
                for (const out of ["generated", "written"]) assert.deepEqual(readFileSync(join(pair.folder, out)), source);
            }
            if (round >= 0) {
                samples[order[0] === a ? 0 : 1].push(first.ns);
                samples[order[1] === a ? 0 : 1].push(second.ns);
            }
        }
    } finally {
        await Promise.all([a.close(), b.close()]);
    }
    const [tsonic, hand] = samples.map(median);
    const ratio = tsonic / hand;
    const status = ratio > 1.5 ? "defect" : ratio > 1.1 ? "review" : "ok";
    console.log(JSON.stringify({ name, target: pair.target, tsonic, hand, ratio, status, samples }));
}

async function run(mode, target, root, selection) {
    assert(["build", "measure"].includes(mode) && ["js", "mojo"].includes(target));
    const supported = Object.keys(groups).filter(key => target === "mojo" || key !== "pointers");
    const all = selection.length ? selection : supported;
    console.log(JSON.stringify({ mode, target, node: process.version, cpu: cpus()[0].model, rounds: 7, units: "ms" }));
    for (const text of all) {
        const [group, only] = text.split(":");
        assert(supported.includes(group) && (!only || groups[group].includes(only)), text);
        const folder = resolve(root, group);
        if (mode === "build") await prepare(folder, group, target);
        else for (const name of only ? [only] : groups[group]) await measure({ target, group, folder }, name);
    }
}

if (process.argv[2] === "hand") {
    const { bench } = await import(pathToFileURL(process.argv[3]));
    for await (const word of process.stdin) {
        assert.equal(word.toString(), "x");
        const [ns, result] = await bench(process.env.CASE);
        console.log(String(ns), result);
    }
} else {
    const [, , mode, target, root, ...groups] = process.argv;
    await run(mode, target, root, groups);
}
