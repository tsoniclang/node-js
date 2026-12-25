# Low-level design of the libraries `node:`

`node-js` is the first of several libraries that offer the same modules: `node:fs`, `node:path` and so on. Each one is for one platform. A program installs the one for its platform, and its source stays the same.

| Library | Platform | Calls | State |
| --- | --- | --- | --- |
| `node-js` | JavaScript | Node | this repository, built |
| `node-cil` | .NET, NativeAOT | `System.IO` and the other libraries of .NET | later |
| `node-mojo` | Mojo | native modules and the system libraries | partial |

The rules of the language for such libraries are in [part 16 of the design of the compiler](https://github.com/tsoniclang/tsonic/blob/main/spec/current/lld/16-our-libraries.md). A missing installed `node:` library is LINK07 on every target. See the [module inventory](HLD.md).

## 1. The form is common, the code is not

**Form:** the modules, exports, types and rules that a program can see. It is common to all libraries, subject to F5. **Code:** what stands in the bodies. It is written for each platform.

    // node-js/src/crypto.ts                          // node-cil/src/crypto.ts, later
    import { randomUUID as uuid } from "crypto";      import { Guid } from "System";

    export function randomUUID(): string {            export function randomUUID(): string {
        return uuid();                                    return Guid.NewGuid().ToString("D");
    }                                                 }

A function of the platform with a similar name is not enough. `File.Exists` of .NET is true for a link whose target is missing, `existsSync` of Node is false. So each library passes the same cases.

| Rule | |
| --- | --- |
| F1 | **No type of a platform is in the form**, also not in a constructor. `Stats` is a class of this library and not the one of Node. A constructor that a program can call is a part of the form and takes only values that every platform has. |
| F2 | The names, the order of inputs and the meaning are those of Node. Names of types are those of `@types/node`, for example `RmOptions`. |
| F3 | Section 4 defines common adaptations to the language. The module page records and justifies each specific difference from Node. Every implementation observes the same differences. |
| F4 | `node-js` defines the form. A change of the form is a change of its version, and the other libraries name the version that they fulfil. |
| F5 | A platform that cannot provide an operation omits it from its own library and records the reason in its scope. Importing it there gives the ordinary missing-export finding. Implementation difficulty is no reason for omission. |
| F6 | Every implemented signature is checked against the scope. A scope change precedes the corresponding implementation. |

## 2. Directories

    node-js/
        tsonic.json                 name node:, target js, private modules listed in internal
        package.json                @tsonic/node-js
        docs/
            design.md               this file
            scope.md                implemented declarations for the scope check
            HLD.md                  module inventory, dependencies and exclusions
            host/, io/, net/        interfaces, file paths and case requirements
        src/                        one file for each module; the path is the name of the import
            path.ts                 node:path
            os.ts
            process.ts
            process.mjs             native calls for operations absent from descriptions
            process.rules.json      what the compiler has to know about it
            fs.ts                   node:fs, the functions that end in Sync, Stats and the options
            fs/promises.ts          node:fs/promises
            fs/stats.ts             Stats and Dirent, without a host import
            fs/options.ts           portable option classes
            fs/from-node.ts         one conversion for both stat operations
            crypto.ts
            timers/promises.ts
        contract/                   what every library has to fulfil
            cases/
                fs/text-utf8.ts     a program that prints
                fs/text-utf8.out    what it has to print
                programs/           longer programs that use several parts together
        test/
            run.mjs                 builds and runs the cases, and compares their output
            scope.mjs               compares docs/scope.md with the exports in src
            paths.mjs               generates clients and direct Node path comparisons
            os.mjs                  compares installed values with live Node controls
            process.mjs             checks interface version and program exit status

- A file in `src` is a module of Node, or it is in `internal` of `tsonic.json`, so that no program can import it.
- A type belongs to the module where Node declares it. Another module imports it from there with `./`.
- A native file needs a reason. In [process](host/process.md), dynamically keyed environment access, event registration, warnings and terminal queries need `src/process.mjs`. The standard stream handles and raw mode use `src/process/native.mjs`. Each native operation has its declaration and rules.

## 3. Rules for the code

1. Use native calls for host operations, encodings, URL parsing, cryptography and compression. Implement portable policy once in Tsonic, including events, listeners, querystring, assertions, pipeline, compose, consumers, parseArgs and format.
2. Node is imported by its short name: `"fs"`, never `"node:fs"`, which is this library.
3. A function of Node that is called gets another name in the import, so that ours can have the name of Node.
4. No cast, no `any`, no `unsafe`. What cannot be written is left out and goes to `docs/scope.md` with the reason.
5. A file is in the order: imports, classes, functions by name.
6. A comment only where something differs from Node, with the reason.

## 4. How the form differs from Node

| In Node | In the form | Reason |
| --- | --- | --- |
| `number` | `int32` for codes and descriptors, `uint32` for counts, `int64` for sizes of files and memory, `float64` for times and fractions | the exact type of the platform |
| `string \| Buffer \| URL` as a path | `string` | |
| a text or bytes, by an option | two signatures: `readFileSync(path): uint8[]` and `readFileSync(path, encoding): string`. `encoding` can only be `"utf8"`; any other text fails. | |
| bytes as an input of a function that ends before it returns | `Slice<uint8>` | no copy at the call. For tasks see below. |
| bytes as a result | `uint8[]` | the program owns them |
| options object | a class with the name from `@types/node`. Required fields are inputs of the constructor, the others are `T \| null` and begin as `null`. | |
| the result depends on an option | a function for each result, if both are in the scope | |
| `undefined` | `null` | |
| any number of inputs (`join`, `resolve`) | one rest parameter `...parts: Slice<string>` | preserves zero, one and many arguments |
| a value that is known only at run time (`EOL`, `argv`, `pid`, `platform`, `sep`) | a function: `EOL()`, `argv()` | a module of Tsonic runs nothing when it is loaded |
| `exit` in a worker ends the worker only | `exit` ends the program and can only be called on the thread on which the program began. Elsewhere it fails with `ERR_WORKER_UNSUPPORTED_OPERATION`. | the same meaning on every platform |
| the size of a file as `number` | `int64`, up to 9007199254740991 bytes. A larger file fails with `ERR_OUT_OF_RANGE`. | Node has rounded a larger number before it gives it to us |
| the first two entries of `argv()` | the program that runs the code and the code; on a platform without that difference both are the program | |
| `process.env.NAME` | `env(name): string \| null` | |
| `Promise<T>` | `Task<T>` | |
| subclass, prototype, `Symbol`, `any` | left out | |

**Errors.** A function that fails throws an `Error`. These texts are promised, always with a colon behind the code:

| Case | Text begins with |
| --- | --- |
| a write to a closed pipe, socket or standard stream that reports a broken pipe | `EPIPE`, never program termination by signal |
| a path that has to exist is missing | `ENOENT` |
| `mkdir` or `symlink` for something that exists | `EEXIST` |
| the system refuses the access | `EACCES` or `EPERM`, as the system says |
| a part of the path is a file and not a directory | `ENOTDIR`, on Windows also `ENOENT` |
| a directory is read as a file | `EISDIR` |
| a text that is not in the list of allowed ones | `ERR_INVALID_ARG_VALUE` |
| a number outside of its range | `ERR_OUT_OF_RANGE` |

Every other text is that of the platform, for example for `rm` of a directory without `recursive`. A library finds the code from the structured error of its platform and never from the end of a message. Pass a leading code through unchanged. Otherwise put the platform code first, as in `src/dns.mjs`.

**When an error arrives.** A function that returns a `Task` never throws at the call. Every error is in the task, also for an input that is not allowed.

**Values from a fixed list**, such as an encoding or the name of a hash, are compared here, and Node is called with the literal in each branch. So the list is the same on every platform and does not depend on how Node was built.

**Bytes and tasks.** A function that keeps bytes after return takes them as `owned<uint8[]>`. The task keeps them until the platform is ready, also if nobody waits for it any more. A `Slice` is only an input of functions that end before they return.

**Paths.** The separator and the rules are those of the system on which the program runs.

**Copies.** A class with values, such as `Stats`, reads them when it is made. So it does not change afterwards, on every platform.

## 5. Example: the class `Stats`

    // src/fs/stats.ts

    export class Stats {
        readonly size: int64;
        readonly mtimeMs: float64;
        private readonly file: boolean;
        private readonly folder: boolean;
        private readonly link: boolean;

        constructor(size: int64, mtimeMs: float64, file: boolean, folder: boolean, link: boolean) {
            this.size = size;
            this.mtimeMs = mtimeMs;
            this.file = file;
            this.folder = folder;
            this.link = link;
        }

        isFile(): boolean { return this.file; }
        isDirectory(): boolean { return this.folder; }
        isSymbolicLink(): boolean { return this.link; }
    }

    // src/fs.ts
    import { statSync as nodeStatSync } from "fs";
    import { toStats } from "./fs/from-node";
    import { Stats } from "./fs/stats";
    export { Stats } from "./fs/stats";
    export function statSync(path: string): Stats { return toStats(nodeStatSync(path)); }

    // src/fs/from-node.ts
    import { Stats as NodeStats } from "fs";
    import { Stats } from "./stats";

    export function toStats(found: NodeStats): Stats {
        // Node has rounded a larger size already.
        const size = found.size();
        if (size > 9007199254740991) {
            throw new Error("ERR_OUT_OF_RANGE: The size of the file must be at most 9007199254740991");
        }
        return new Stats(
            int64(size),
            found.mtimeMs(),
            found.isFile(),
            found.isDirectory(),
            found.isSymbolicLink()
        );
    }

`lstatSync` and the functions of `node:fs/promises` use `toStats` too. The module is in `internal`, because a program must not see the class of Node.

`found.size()` is written with parentheses, because a field of a class of Node is described as a function that reads it. `int64(…)` cannot find a rounding that happened before, so the size is compared first.

## 6. Tests

1. **Cases.** A case is a program that prints, with its expected output beside it. Module test lists are required scenarios. The executable programs are under `contract/cases`.
2. A case makes its files in a new folder below a folder that it is given, and leaves nothing behind.
3. A case does not print what differs between systems: absolute paths, times, sizes of memory.
4. Each signature requires a case for the ordinary way, for the empty or largest input, and for each error that the scope names.
5. Compare behavior directly with Node, subject to the documented differences. Use the same inputs for the host control and the installed clients, including path syntax, file contents and coded errors. Check variable results by their promised properties.
6. The case of an error checks the whole code, and that the function did throw.
7. The cases for paths expect a system with `/`. `test/paths.mjs` supplies two generated clients, `path/many.ts` and `path/windows.ts`. Use Node's POSIX and Windows path operations on the same inputs in the client's working directory. Keep these cases in the full inventory for every target.
8. `test/scope.mjs` follows named exports in each provider and compares its public modules and signatures in both directions with the same checked `scope.md` and linked pages. Check each overload, constructors, field order, access, ownership, origins and abilities under LINK08. Reject duplicate entries and helpers exposed as public modules. Native checks verify thread, retention, failure and cleanup rules. Only documented F5 omissions qualify as platform limits.

9. `test/os.mjs` supplies `os/platform.ts`. Compare the full sets of names and values for signals, errno and priorities. Check the sorted network interface names, address counts, MAC and IP fields against Node on the host. Compare total memory exactly. Use tolerances for free memory, uptime and load averages.

10. `test/process.mjs` checks the declared version against the running Node interpreter. Check the process status after a normal return, a file read task, clearing a previously assigned status and an uncaught error, with the status set to 3. Compare every byte of a write larger than a pipe buffer through ordinary return.

Check both missing files and paths through a regular file. With
`throwIfNoEntry` false, ENOENT gives null for `statSync`, `lstatSync`
and task `lstat`. ENOTDIR gives null for `statSync` and remains an
error for both `lstat` forms. Task `stat` takes no options.

### Installed clients

`test/run.mjs` owns the client list, sources, fixtures, controls and
comparisons. By default it installs this library and uses `tsonic-js`.
For another target, `TSONIC_PROVIDER` names the package root to check and
`TSONIC_DRIVER` names the module that exports
`async runClient(folder, provider)`. Both paths passed to the driver are
absolute. The runner writes `src/main.ts`, prepares the fixtures and keeps
them alive until the run ends. The driver installs the package and its
declared dependencies, builds the program and runs it in that folder.
Scratch folders are under the selected provider's `.temp`.

The result has `ok`, `code`, `output` and `errors`. Output and error output
stay separate. A failed build has `ok: false` and `code: "build"` so it
cannot pass a case expecting a particular exit code. Every target uses the
same output, error, exit and cleanup checks.

During implementation a provider keeps `test/pending.json`, an array of
pairs of exact client path and missing dependency. The dependency names its missing module and expected unresolved operations. Only the listed client diagnostics count as a pending result. Validate names against the
whole inventory, including generated clients, even on a focused run.
Duplicates, unknown paths and empty reasons fail. Attempt each selected
client, including the listed ones. A listed success or an unlisted failure
fails the check. Count pending clients separately and show their dependency.
They grant no scope exception. The completed provider has no pending clients.

| Additional installed clients under `contract/cases` | Checks |
| --- | --- |
| `child/overloads.ts`, `threads/limits.ts` | Spawn, completion, worker options, parent communication and transfer |
| `crypto/operations.ts`, `util/records.ts` | Overloaded calls, byte and text results, option records |
| `stream/dispatch.ts`, `stream/failed-stage.ts` | Interface calls and the effect of a transform failure on the source and sink |
| `net/connections.ts`, `net/tls-sockets.ts` | Local and remote addresses, session delivery, bytes and close |
| `net/http-client.ts`, `net/http-server.ts`, `net/http-header-values.ts`, `net/https-server.ts` | Request and response callbacks, headers and upgrade delivery with loopback peers |

### Shared client coverage

Each public function, overload, constructor, method, field or constant
requires a use in a checked common client. Aliases share the declaration
they forward. Type names and headings alone do not count. A field read
or write counts. A client release of a class value counts its release
hook. Its source position starts at the `@drop` annotation, as in the
checked declaration. An interface member requires a call through that interface or a bound
that includes it. A call through the class counts the class member.

A declaration with an input type outside the public module exports,
including a type inside another input, may require a call inside the
library. This exception applies only when no public declaration supplies
a value of that type. Count an actual call to that declaration reachable
from the checked client. Other declarations require client uses. The
closed bodies establish reachability. Ordinary, limit and error cases
still have to run.

Once per full JavaScript run, `test/run.mjs` supplies the exact client
sources, including generated programs, to the test reader in
`tsonic-js/test/support/uses.mjs`. `TSONIC_USES` may name another copy of
this script. `TSONIC_ROOT` names the compiler checkout. Without these
overrides both projects are siblings of this package. The reader uses the Tsonic compiler's
selected calls, fields and constants. `test/scope.mjs` matches each by
declaring module and source offset. An interface call uses the source offset of the interface name
and the ordered slot. A target that the compiler cannot identify counts for
no declaration. No target-specific provider repeats this check.

`test/uncovered.json` lists outstanding signatures by defining file.
Reject missing, duplicate, stale or already covered entries. Report
covered and outstanding totals independently of client execution results.
Each completed group removes its outstanding entries. The completed
suite leaves the list empty.

## 7. Module boundaries

The [inventory](HLD.md) links every group. For `node:a/b` the public file
is `src/a/b.ts`. Relative imports share the types of that module. Every
other helper module is listed in `internal`. Each native operation of
`src/a/b.ts` lives in `src/a/b.mjs` with `src/a/b.rules.json`.
No helper module becomes a new public import by accident.

`node:events` owns EventSubscription. A registration returns one removable
subscription. Closing it twice is safe. A callback kept after registration
is owned. Only the registering thread invokes it. Removing a subscription
does not undo work already started. Listeners that can retain data receive
an owned value or a handle whose aliases refer to the same host object.

`node:stream` owns Readable, Writable and Duplex. A read returns one fresh
chunk or null at EOF. An empty chunk is data. Writes respect backpressure,
end finishes pending writes and close aborts outstanding operations.
A handle borrowed from process-wide standard streams cannot shut down the
process stream. A child process owns its pipes. Closing a pipe leaves the
child's exit status observable. A linked socket, stream and request share
one native lifetime. Closing through one alias is visible to the others.

An operation with a complete and exact description calls the bare platform
module. For erased listeners, computed options, dynamically keyed maps and
missing overloads, the native file translates the typed fields into one
platform call. It has no fallback implementation or global registry.
Rules describe identity, receiver, thread, retention, callback timing,
reentry and errors for that call. Validation and policy belong in Tsonic.

## 8. JavaScript implementation boundary

The type table in tsonic-js, design part 6, section 8 governs each native
operation. Apply these rules to every matching signature and callback.

| Signature | JavaScript implementation and verification |
| --- | --- |
| `Task<R>` | Return a Promise. The target performs conversion in both directions and observes late rejections. Validate inside the task. A task close ends its wait. To cancel work use an owned guard whose drop aborts it. Hand off that guard with a live result. Test closing before and after settlement, including a late handle and a late error. |
| Byte arrays and slices | The target passes Uint8Array, including Buffer. Read a lent slice only until return. Retain only owned input. Transfer the result permanently. Never give away storage that a pool will overwrite. |
| Other values | A nonbyte slice has data, start and count. A 64-bit integer is a bigint. Map absence to null. |
| `AsyncSequence<T>` | A native async iterable yields one item per request. Early close calls return once. An outstanding read can defer completion. Use a drop guard to destroy a stream when immediate cancellation is promised. |
| Subscription or callback | Specify the actual time, repetition, overlap, failure and thread rules on each call. Observe the Promise of an asynchronous callback. Deliver its failure to the owning operation or its documented error channel. |

A native helper does not import target internals, implement a scheduler,
infer the layout of a wrapper or retain a loan. Only exact described calls
use bare imports. For a missing form, declare a small typed native operation
with its rules. Keep the library's decisions in Tsonic. Each group verifies
the required compiler features against the build that implements them.

## 9. Portable sources

Where the declarations have bodies independent of Node, the library owns
one source file for those types. Other platforms can compare that file
byte for byte. The public module re-exports the type from its private file.
No host import, native declaration or host-only field belongs there.

| Source | Contents |
| --- | --- |
| src/fs/stats.ts | Stats, StatFs and Dirent |
| src/fs/options.ts | File, directory, stream and watch options |
| src/os/values.ts | CPU, network, user and constant snapshots |
| src/path/parts.ts | The single ParsedPath used by all three path modules |
| src/process/values.ts | Process snapshots, validation and the supported signal names |
| src/url/parts.ts | QueryEntry, LegacyUrl and HttpUrlOptions |
| src/querystring/options.ts | ParseOptions and StringifyOptions |

The internal list in `tsonic.json` names the private modules, including
implementation helpers. The scope test follows named re-exports and
compares public members in both directions.

## 10. Compiler requirements

Every class member repeated with different parameter types requires method
overload selection. The same applies to a repeated static name. Repeated
constructors require constructor selection. Each constructor initializes the
whole object. Rest inputs and class constants also require the corresponding
language support. The overload sets in the scope use one name per operation.
An internal handle parameter is visible only to the package that owns it.
Only a class with no public construction path uses a private constructor.
