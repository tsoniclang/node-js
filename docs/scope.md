# Scope

Every function, class and type of the library. State: `written` (not built; the cases give the expected output on Node), `tested`. Nothing else is exported.

## node:path — written

    export function basename(path: string): string;
    export function basename(path: string, suffix: string): string;
    export function dirname(path: string): string;
    export function extname(path: string): string;
    export function isAbsolute(path: string): boolean;
    export function join(a: string, …): string;                 // 1 to 8 inputs
    export function normalize(path: string): string;
    export function relative(from: string, to: string): string;
    export function resolve(a: string, …): string;              // 1 to 8 inputs
    export function sep(): string;

## node:os — written

    export function EOL(): string;
    export function arch(): string;
    export function availableParallelism(): uint32;
    export function homedir(): string;
    export function hostname(): string;
    export function platform(): string;
    export function tmpdir(): string;

## node:process — written

    export class WriteStream { constructor(error: boolean); write(text: string): void }
    export function argv(): string[];
    export function cwd(): string;
    export function env(name: string): string | null;
    export function exit(code: int32): never;
    export function pid(): int32;
    export function platform(): string;
    export function stderr(): WriteStream;
    export function stdout(): WriteStream;

## node:fs — written

    export class MakeDirectoryOptions { constructor(); recursive: boolean | null }
    export class RmOptions { constructor(); force: boolean | null; recursive: boolean | null }
    export class Stats { constructor(size: int64, mtimeMs: float64, file: boolean, folder: boolean, link: boolean); readonly size: int64; readonly mtimeMs: float64; isFile(): boolean; isDirectory(): boolean; isSymbolicLink(): boolean }
    export function appendFileSync(path: string, data: string): void;
    export function copyFileSync(from: string, to: string): void;
    export function existsSync(path: string): boolean;
    export function lstatSync(path: string): Stats;
    export function mkdirSync(path: string): void;
    export function mkdirSync(path: string, options: MakeDirectoryOptions): void;
    export function mkdtempSync(prefix: string): string;
    export function readFileSync(path: string): uint8[];
    export function readFileSync(path: string, encoding: string): string;
    export function readdirSync(path: string): string[];          // in no fixed order
    export function realpathSync(path: string): string;
    export function renameSync(from: string, to: string): void;
    export function rmSync(path: string): void;
    export function rmSync(path: string, options: RmOptions): void;
    export function statSync(path: string): Stats;
    export function symlinkSync(target: string, path: string): void;
    export function unlinkSync(path: string): void;
    export function writeFileSync(path: string, data: string): void;
    export function writeFileSync(path: string, data: Slice<uint8>): void;

## node:crypto — written

    export function hash(algorithm: string, data: string): string;          // hex in small letters
    export function hash(algorithm: string, data: Slice<uint8>): string;
    export function randomBytes(count: uint32): uint8[];
    export function randomUUID(): string;

`algorithm` is `md5`, `sha1`, `sha256`, `sha384` or `sha512`. Any other text is an error with `ERR_INVALID_ARG_VALUE`.

## node:fs/promises — written

`copyFile`, `mkdir`, `mkdtemp`, `readFile`, `readdir`, `rename`, `rm`, `stat`, `writeFile`, `unlink`: the inputs of the functions of `node:fs` with `Sync`, the result as a `Task`. Bytes are taken as `owned<uint8[]>`. The classes come from `../fs`.

## node:timers/promises — written

    export function setTimeout(milliseconds: uint32): Task<void>;

## Differences from Node that are not in the table of the design

| Function | Difference | Reason |
| --- | --- | --- |
| `hash` | bytes can be a slice, and the result is always hex | the program that needs it, and one result |
| `readFileSync(path, encoding)` | only `"utf8"`; bytes that are not UTF-8 become U+FFFD, as in Node | a program that has to know reads bytes and decodes them itself |

## Left out

Everything else of these modules. `child_process`, `url`, `util`, `assert`, `zlib`, `events`, `stream`, `http`, `https`, `net`, `tls`, `dns`, `readline`, `timers`, `worker_threads`, `v8` and `perf_hooks` are not part of the first version.
