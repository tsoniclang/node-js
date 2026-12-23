# Low-level design of the libraries `node:`

`node-js` is the first of several libraries that offer the same modules: `node:fs`, `node:path` and so on. Each one is for one platform. A program installs the one for its platform, and its source stays the same.

| Library | Platform | Calls | State |
| --- | --- | --- | --- |
| `node-js` | JavaScript | Node | this repository |
| `node-cil` | .NET, NativeAOT | `System.IO` and the other libraries of .NET | later |
| `node-mojo`, `node-rust` | Mojo, Rust | their standard libraries | later |

The rules of the language for such libraries are in [part 16 of the design of the compiler](https://github.com/tsoniclang/tsonic/blob/main/spec/current/lld/16-our-libraries.md). Without this library, `node:fs` in a program for JavaScript is Node's own module.

State: proposed. Nothing here is built.

## 1. The form is common, the code is not

**Form:** the modules, exports, types and rules that a program can see. It is the same in every library. **Code:** what stands in the bodies. It is written for each platform.

    // node-js/src/fs.ts                              // node-cil/src/fs.ts, later
    import { existsSync as exists } from "fs";        import { File, Directory } from "System.IO";

    export function existsSync(path: string)          export function existsSync(path: string)
        : boolean {                                       : boolean {
        return exists(path);                              return File.Exists(path) || Directory.Exists(path);
    }                                                 }

| Rule | |
| --- | --- |
| F1 | **No type of a platform is in the form.** `Stats` is a class of this library and not the one of Node. A private field may hold an object of Node. So .NET can offer the same class with another field. |
| F2 | The names, the order of inputs and the meaning are those of Node. Names of types are those of `@types/node`, for example `RmOptions`. |
| F3 | Where the language cannot say something in the way of Node, section 4 decides, and nobody else. |
| F4 | `node-js` defines the form. A change of the form is a change of its version, and the other libraries name the version that they fulfil. |
| F5 | What one platform cannot have is in none of the libraries. |
| F6 | A function is in the form only if it is in `docs/scope.md`. |

## 2. Directories

    node-js/
        tsonic.json                 { "name": "node:", "targets": ["js"] }
        package.json                @tsonic/node-js
        docs/
            design.md               this file
            platforms.md            what .NET and Mojo use for each function
            scope.md                every function: planned, written, tested or left out with the reason
        src/                        one file for each module; the path is the name of the import
            path.ts                 node:path
            os.ts
            process.ts
            process.mjs             the one native file: what a description has no form for
            process.rules.json      what the compiler has to know about it
            fs.ts                   node:fs, the functions that end in Sync, Stats and the options
            fs/promises.ts          node:fs/promises
            crypto.ts
            child_process.ts
            timers/promises.ts
        contract/                   what every library has to fulfil
            form.txt                all modules with their exports and types, written by a program
            cases/
                fs/read-text.ts     a program that prints
                fs/read-text.out    what it has to print
        test/
            contract.test.mjs       builds and runs the cases, compares the form
            scope.test.mjs          scope.md and the exports are the same list

    node-cil/                       later: the same paths in src, other bodies
        tsonic.json                 { "name": "node:", "targets": ["cil"] }
        node-cil.csproj
        src/path.ts, src/fs.ts, …
        test/                       runs contract/ of the version of node-js that it fulfils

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
| bytes as an input | `Slice<uint8>` | no copy at the call |
| bytes as a result | `uint8[]` | the program owns them |
| options object | a class with the name from `@types/node`. Required fields are inputs of the constructor, the others are `T \| null` and begin as `null`. | |
| the result depends on an option | a function for each result, if both are in the scope | |
| `undefined` | `null` | |
| any number of inputs (`join`, `resolve`) | signatures with 1 to 8 inputs | the language has no such input |
| a value that is known only at run time (`EOL`, `argv`, `pid`, `platform`, `sep`) | a function: `EOL()`, `argv()` | a module of Tsonic runs nothing when it is loaded |
| the first two entries of `argv()` | the program that runs the code and the code; on a platform without that difference both are the program | |
| `process.env.NAME` | `env(name): string \| null` | |
| `Promise<T>` | `Task<T>` | |
| subclass, prototype, `Symbol`, `any` | left out | |

**Errors.** A function that fails throws an `Error`. Its text begins with the code of Node and a colon: `ENOENT: …`. Another platform finds the same code from its own error. The rest of the text can differ. A program does not decide by it: it asks before, for example with `existsSync`.

**Paths.** The separator and the rules are those of the system on which the program runs.

**Copies.** A class with values, such as `Stats`, reads them when it is made. So it does not change afterwards, on every platform.

## 5. Example: the class `Stats`

    import { statSync as stat } from "fs";

    export class Stats {
        readonly size: int64;
        readonly mtimeMs: float64;
        private readonly file: boolean;
        private readonly folder: boolean;

        constructor(size: int64, mtimeMs: float64, file: boolean, folder: boolean) {
            this.size = size;
            this.mtimeMs = mtimeMs;
            this.file = file;
            this.folder = folder;
        }

        isFile(): boolean { return this.file; }
        isDirectory(): boolean { return this.folder; }
    }

    export function statSync(path: string): Stats {
        const found = stat(path);
        return new Stats(int64(found.size()), found.mtimeMs(), found.isFile(), found.isDirectory());
    }

`found.size()` is written with parentheses, because a field of a class of Node is described as a function that reads it. `int64(…)` fails if the number does not fit, and never rounds.

## 6. Tests

1. **Cases.** A case is a program that prints, with its expected output beside it. The same cases run with every library. For a case without a difference of section 4, `node-js` also runs it without the library, against Node itself.
2. A case makes its files in a new folder below a folder that it is given, and leaves nothing behind.
3. A case does not print what differs between systems: absolute paths, times, sizes of memory.
4. Each function has a case for the ordinary way, for the empty or largest input, and for each error that the scope names.
5. `form.txt` is compared with the library. The form of another library is compared with the same file.
6. `scope.md` and the exports are the same list, in both directions.

## 7. Order

| Wave | Modules | Needs from the compiler |
| ---: | --- | --- |
| 1 | path, os, process, fs, crypto, child_process | step 5: calls of a library |
| 2 | fs/promises, timers/promises | step 6: tasks of a library |

**Only what is essential** (decided by Jeswin on 2026-12-23): what a command line, a build tool or a generator of a website needs. The archived libraries for Rust and .NET had 23 modules. Those that are not in the table are not part of the first version.

The first ones to add later are `http`, `events` and `stream`. They need a decision about the form of events first: in Node the type of the listener depends on a text, as in `server.on("request", …)`.

Until step 5 of the compiler exists, the code cannot be built. It counts as written, and as working only after the cases have run.

## 8. Open

1. The form of events.
2. The path logic of `node-cil` can be written in Tsonic alone. Then it could be one library for every platform except JavaScript. That is decided with `node-cil`.
