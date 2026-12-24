# Scope

Every function, class and type of the library. Nothing else is exported.

These files in `src` are no modules of Node. Other files of the library use them, and a program does not import them:

- `src/fs/stats.ts`

## node:path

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

## node:os

    export function EOL(): string;
    export function arch(): string;
    export function availableParallelism(): uint32;
    export function homedir(): string;
    export function hostname(): string;
    export function platform(): string;
    export function tmpdir(): string;

## node:process

    export class WriteStream { constructor(error: boolean); write(text: string): void }
    export function argv(): string[];
    export function cwd(): string;
    export function env(name: string): string | null;
    export function exit(code: int32): never;
    export function pid(): int32;
    export function platform(): string;
    export function stderr(): WriteStream;
    export function stdout(): WriteStream;

## node:fs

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

## node:crypto

    export function hash(algorithm: string, data: string): string;          // hex in small letters
    export function hash(algorithm: string, data: Slice<uint8>): string;
    export function randomBytes(count: uint32): uint8[];
    export function randomUUID(): string;

`algorithm` is `md5`, `sha1`, `sha256`, `sha384` or `sha512`. Any other text is an error with `ERR_INVALID_ARG_VALUE`.

## node:fs/promises

    export function copyFile(from: string, to: string): Task<void>;
    export function mkdir(path: string): Task<void>;
    export function mkdir(path: string, options: MakeDirectoryOptions): Task<void>;
    export function mkdtemp(prefix: string): Task<string>;
    export function readFile(path: string): Task<uint8[]>;
    export function readFile(path: string, encoding: string): Task<string>;
    export function readdir(path: string): Task<string[]>;         // in no fixed order
    export function rename(from: string, to: string): Task<void>;
    export function rm(path: string): Task<void>;
    export function rm(path: string, options: RmOptions): Task<void>;
    export function stat(path: string): Task<Stats>;
    export function unlink(path: string): Task<void>;
    export function writeFile(path: string, data: string): Task<void>;
    export function writeFile(path: string, data: owned<uint8[]>): Task<void>;

These are the functions of `node:fs` with `Sync`, with the result as a `Task`. The classes `MakeDirectoryOptions`, `RmOptions` and `Stats` are those of `node:fs`.

## node:timers/promises

    export function setTimeout(milliseconds: uint32): Task<void>;

## Differences from Node that are not in the table of the design

| Function | Difference | Reason |
| --- | --- | --- |
| `hash` | bytes can be a slice, and the result is always hex | the program that needs it, and one result |
| `readFileSync(path, encoding)` | only `"utf8"`; bytes that are not UTF-8 become U+FFFD, as in Node | a program that has to know reads bytes and decodes them itself |

## Left out

Everything else of these modules. `child_process`, `url`, `util`, `assert`, `zlib`, `events`, `stream`, `http`, `https`, `net`, `tls`, `dns`, `readline`, `timers`, `worker_threads`, `v8` and `perf_hooks` are not part of the first version.
