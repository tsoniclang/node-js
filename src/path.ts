import {
    basename as nodeBasename,
    dirname as nodeDirname,
    extname as nodeExtname,
    isAbsolute as nodeIsAbsolute,
    join as nodeJoin,
    normalize as nodeNormalize,
    relative as nodeRelative,
    resolve as nodeResolve,
    sep as nodeSep
} from "path";

export function basename(path: string): string { return nodeBasename(path); }

export function basename(path: string, suffix: string): string { return nodeBasename(path, suffix); }

export function dirname(path: string): string { return nodeDirname(path); }

export function extname(path: string): string { return nodeExtname(path); }

export function isAbsolute(path: string): boolean { return nodeIsAbsolute(path); }

export function join(a: string): string { return nodeJoin(a); }

export function join(a: string, b: string): string { return nodeJoin(a, b); }

export function join(a: string, b: string, c: string): string { return nodeJoin(a, b, c); }

export function join(a: string, b: string, c: string, d: string): string { return nodeJoin(a, b, c, d); }

export function join(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string
): string { return nodeJoin(a, b, c, d, e); }

export function join(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string,
    f: string
): string { return nodeJoin(a, b, c, d, e, f); }

export function join(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string,
    f: string,
    g: string
): string { return nodeJoin(a, b, c, d, e, f, g); }

export function join(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string,
    f: string,
    g: string,
    h: string
): string { return nodeJoin(a, b, c, d, e, f, g, h); }

export function normalize(path: string): string { return nodeNormalize(path); }

export function relative(from: string, to: string): string { return nodeRelative(from, to); }

export function resolve(a: string): string { return nodeResolve(a); }

export function resolve(a: string, b: string): string { return nodeResolve(a, b); }

export function resolve(a: string, b: string, c: string): string { return nodeResolve(a, b, c); }

export function resolve(a: string, b: string, c: string, d: string): string { return nodeResolve(a, b, c, d); }

export function resolve(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string
): string { return nodeResolve(a, b, c, d, e); }

export function resolve(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string,
    f: string
): string { return nodeResolve(a, b, c, d, e, f); }

export function resolve(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string,
    f: string,
    g: string
): string { return nodeResolve(a, b, c, d, e, f, g); }

export function resolve(
    a: string,
    b: string,
    c: string,
    d: string,
    e: string,
    f: string,
    g: string,
    h: string
): string { return nodeResolve(a, b, c, d, e, f, g, h); }

export function sep(): string { return nodeSep(); }
