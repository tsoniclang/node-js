# node-js

Modules of Node for programs in [Tsonic](https://github.com/tsoniclang/tsonic) that run on JavaScript.

| Module | Contents |
| --- | --- |
| `node:fs`, `node:fs/promises` | files and folders |
| `node:path` | paths |
| `node:os` | the computer and its folders |
| `node:process` | arguments, environment, output, end of the program |
| `node:crypto` | hashes and random values |
| `node:timers/promises` | waiting |

This is a part of the interface of Node, not all of it. [Scope](docs/scope.md) lists every function. Targets for .NET and Mojo come later. Their libraries will have the same names and types, so that a program which uses this library can be built for them too.

## Use

```sh
npm install @tsonic/node-js
```

```ts
import { readFileSync } from "node:fs";
import { argv, stdout } from "node:process";

export function main(): void {
    const names = argv();
    if (names.count > 2) stdout().write(readFileSync(names[2], "utf8"));
}
```

For a function of Node that is not here, install `@types/node` in a program without this library. The compiler then reads the types of Node itself. Such a program runs on Node only.

## Tests

`contract/cases` has programs and their output. `npm test` compares the scope with the exports, builds each one with the command `tsonic-js`, runs it and compares the output. It needs an installed `tsonic-js`, or `TSONIC_JS` with the path of its start file, such as `../tsonic-js/dist/command/start.mjs`.

[Design](docs/design.md) has the files, the rules and the limits.

## License

See [LICENSE](LICENSE).
