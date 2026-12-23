# Scope

Every function, class and type of the library. State: `planned`, `written` (not built), `tested`. Nothing else is exported.

## node:path — planned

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

## node:os — planned

    export function EOL(): string;
    export function arch(): string;
    export function availableParallelism(): uint32;
    export function homedir(): string;
    export function hostname(): string;
    export function platform(): string;
    export function tmpdir(): string;

## node:process — planned

    export class WriteStream { write(text: string): void }
    export function argv(): string[];
    export function chdir(path: string): void;
    export function cwd(): string;
    export function env(name: string): string | null;
    export function exit(code: int32): never;
    export function exitCode(): int32 | null;
    export function exitCode(code: int32): void;
    export function pid(): int32;
    export function platform(): string;
    export function stderr(): WriteStream;
    export function stdout(): WriteStream;

## node:fs — planned

    export class MakeDirectoryOptions { recursive: boolean | null }
    export class RmOptions { force: boolean | null; recursive: boolean | null }
    export class Stats { readonly size: int64; readonly mtimeMs: float64; isFile(): boolean; isDirectory(): boolean; isSymbolicLink(): boolean }
    export function appendFileSync(path: string, data: string): void;
    export function copyFileSync(from: string, to: string): void;
    export function existsSync(path: string): boolean;
    export function lstatSync(path: string): Stats;
    export function mkdirSync(path: string): void;
    export function mkdirSync(path: string, options: MakeDirectoryOptions): void;
    export function mkdtempSync(prefix: string): string;
    export function readFileSync(path: string): uint8[];
    export function readFileSync(path: string, encoding: string): string;
    export function readdirSync(path: string): string[];          // sorted by compare
    export function realpathSync(path: string): string;
    export function renameSync(from: string, to: string): void;
    export function rmSync(path: string): void;
    export function rmSync(path: string, options: RmOptions): void;
    export function statSync(path: string): Stats;
    export function symlinkSync(target: string, path: string): void;
    export function unlinkSync(path: string): void;
    export function writeFileSync(path: string, data: string): void;
    export function writeFileSync(path: string, data: Slice<uint8>): void;

## node:crypto — planned

    export class Hash { update(data: string): void; update(data: Slice<uint8>): void; digest(): uint8[]; digest(encoding: string): string }
    export function createHash(algorithm: string): Hash;
    export function hash(algorithm: string, data: string): string;      // hex
    export function randomBytes(count: uint32): uint8[];
    export function randomUUID(): string;

## node:child_process — planned

    export class SpawnSyncReturns { readonly status: int32 | null; readonly stdout: string; readonly stderr: string }
    export function spawnSync(command: string, args: string[]): SpawnSyncReturns;     // never through a shell

## node:fs/promises — planned, wave 2

`copyFile`, `mkdir`, `mkdtemp`, `readFile`, `readdir`, `rename`, `rm`, `stat`, `writeFile`, `unlink`: the inputs of the functions of `node:fs` with `Sync`, the result as a `Task`. The classes come from `../fs`.

## node:timers/promises — planned, wave 2

    export function setTimeout(milliseconds: uint32): Task<void>;

## Differences from Node that are not in the table of the design

| Function | Difference | Reason |
| --- | --- | --- |
| `readdirSync`, `readdir` | the names are sorted | Node gives the order of the file system, which differs between systems |
| `Hash.update` | returns nothing | returning the same object needs two names for one owner |
| `Hash.digest(encoding)`, `readFileSync(path, encoding)` | `"hex"` and `"base64"` for a digest, `"utf8"` for a file; any other text fails | the same list on every platform |
| `spawnSync` | the output is text in UTF-8, and a command that does not start is an error | one result instead of a union with a field `error` |

## Left out

Everything else of these modules. `url`, `util`, `assert`, `zlib`, `events`, `stream`, `http`, `https`, `net`, `tls`, `dns`, `readline`, `timers`, `worker_threads`, `v8` and `perf_hooks` are not part of the first version.
