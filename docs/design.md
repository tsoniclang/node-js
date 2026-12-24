# Low-level design of the libraries `node:`

`node-js` is the first of several libraries that offer the same modules: `node:fs`, `node:path` and so on. Each one is for one platform. A program installs the one for its platform, and its source stays the same.

| Library | Platform | Calls | State |
| --- | --- | --- | --- |
| `node-js` | JavaScript | Node | this repository, built |
| `node-cil` | .NET, NativeAOT | `System.IO` and the other libraries of .NET | later |
| `node-mojo`, `node-rust` | Mojo, Rust | their standard libraries | later |

The rules of the language for such libraries are in [part 16 of the design of the compiler](https://github.com/tsoniclang/tsonic/blob/main/spec/current/lld/16-our-libraries.md). Without this library, `node:fs` in a program for JavaScript is Node's own module.

## 1. The form is common, the code is not

**Form:** the modules, exports, types and rules that a program can see. It is the same in every library. **Code:** what stands in the bodies. It is written for each platform.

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
| F3 | Where the language cannot say something in the way of Node, section 4 decides, and nobody else. |
| F4 | `node-js` defines the form. A change of the form is a change of its version, and the other libraries name the version that they fulfil. |
| F5 | What one platform cannot have is in none of the libraries. |
| F6 | A function is in the form only if it is in `docs/scope.md`. |

## 2. Directories

    node-js/
        tsonic.json                 { "name": "node:", "targets": ["js"], "internal": ["fs/stats"] }
        package.json                @tsonic/node-js
        docs/
            design.md               this file
            platforms.md            what .NET and Mojo use for each function
            scope.md                every function, and what is left out with the reason
        src/                        one file for each module; the path is the name of the import
            path.ts                 node:path
            os.ts
            process.ts
            process.mjs             the one native file: what a description has no form for
            process.rules.json      what the compiler has to know about it
            fs.ts                   node:fs, the functions that end in Sync, Stats and the options
            fs/promises.ts          node:fs/promises
            fs/stats.ts             the one conversion of what stat gives, for both
            crypto.ts
            timers/promises.ts
        contract/                   what every library has to fulfil
            form.txt                all modules with their exports and types (not written yet)
            cases/
                fs/read-text.ts     a program that prints
                fs/read-text.out    what it has to print
                programs/           longer programs that use several parts together
        test/
            run.mjs                 builds and runs the cases, and compares their output
            scope.mjs               compares docs/scope.md with the exports in src

    node-cil/                       later: the same paths in src, other bodies
        tsonic.json                 { "name": "node:", "targets": ["cil"] }
        node-cil.csproj
        src/path.ts, src/fs.ts, …
        test/                       runs contract/ of the version of node-js that it fulfils

- A file in `src` is a module of Node, or it is in `internal` of `tsonic.json`, so that no program can import it.
- A type belongs to the module where Node declares it. Another module imports it from there with `./`.
- A native file needs a reason. `process.env` of Node is an object with any keys, and a description has no form for that. `stdout` has a type that is computed. So `process.mjs` has three small functions: read a variable, write to the output, write to the error output. There is no other native file.

## 3. Rules for the code

1. **Thin.** Call Node, convert, return. No cache, no state, no second implementation of something that Node does.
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
| any number of inputs (`join`, `resolve`) | signatures with 1 to 8 inputs | the language has no such input |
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
| a path that has to exist is missing | `ENOENT` |
| `mkdir` or `symlink` for something that exists | `EEXIST` |
| the system refuses the access | `EACCES` or `EPERM`, as the system says |
| a part of the path is a file and not a directory | `ENOTDIR`, on Windows also `ENOENT` |
| a directory is read as a file | `EISDIR` |
| a text that is not in the list of allowed ones | `ERR_INVALID_ARG_VALUE` |
| a number outside of its range | `ERR_OUT_OF_RANGE` |

Every other text is that of the platform, for example for `rm` of a directory without `recursive`. A library finds the code from the structured error of its platform and never from the end of a message. Node writes the code at the beginning of the text already, so `node-js` passes it on.

**When an error arrives.** A function that returns a `Task` never throws at the call. Every error is in the task, also for an input that is not allowed.

**Values from a fixed list**, such as an encoding or the name of a hash, are compared here, and Node is called with the literal in each branch. So the list is the same on every platform and does not depend on how Node was built.

**Bytes and tasks.** Without `Sync` a function takes bytes as `owned<uint8[]>`. The task keeps them until the platform is ready, also if nobody waits for it any more. A `Slice` is only an input of functions that end before they return.

**Paths.** The separator and the rules are those of the system on which the program runs.

**Copies.** A class with values, such as `Stats`, reads them when it is made. So it does not change afterwards, on every platform.

## 5. Example: the class `Stats`

    // src/fs.ts
    import { statSync as nodeStatSync } from "fs";
    import { toStats } from "./fs/stats";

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

    export function statSync(path: string): Stats { return toStats(nodeStatSync(path)); }

    // src/fs/stats.ts
    import { Stats as NodeStats } from "fs";
    import { Stats } from "../fs";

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

1. **Cases.** A case is a program that prints, with its expected output beside it. The same cases run with every library.
2. A case makes its files in a new folder below a folder that it is given, and leaves nothing behind.
3. A case does not print what differs between systems: absolute paths, times, sizes of memory.
4. Each signature has a case for the ordinary way, for the empty or largest input, and for each error that the scope names.
5. Not written yet: `form.txt` is made from the checked headers with the comparison of LINK08, with origins, access, abilities and constructors. It is changed only on purpose, in a commit of its own, and a test compares the library with it. The form of another library is compared with the same file.
6. The case of an error checks the whole code, and that the function did throw.
7. The cases for paths expect a system with `/`.
8. `scope.md` and the exports are the same list, in both directions. `test/scope.mjs` compares the modules, the signatures and the members of the classes.

## 7. Which modules

**Only what is essential:** what a command line, a build tool or a generator of a website needs. These are path, os, process, fs, crypto, fs/promises and timers/promises.

`child_process` is left out: nothing in our programs needs it, and signals, pipes and a command that does not start differ between platforms. The first ones to add later are `http`, `events` and `stream`. They need a decision about the form of events first: in Node the type of the listener depends on a text, as in `server.on("request", …)`.

## 8. Open

1. The form of events.
2. The path logic of `node-cil` can be written in Tsonic alone. Then it could be one library for every platform except JavaScript. That is decided with `node-cil`.
