# @tsonic/node-js

This package provides the `node:` modules for [Tsonic](https://github.com/tsoniclang/tsonic) programs that run on Node.js.
Use Node.js 26 starting with 26.13.1. The full test suite runs on Linux x64.
For the same imports on Mojo, use [`node-mojo`](https://github.com/tsoniclang/node-mojo).

## Read a file

Install the compiler and the library in your Tsonic project.

```sh
npm install --save-dev tsonic @tsonic/javascript
npm install @tsonic/node-js
```

Save this program as `src/main.ts`. It writes the contents of the first file named on the command line to standard output.

```ts
import { readFileSync } from "node:fs";
import { argv, stdout } from "node:process";

export function main(): void {
    const args = argv();
    if (args.count > 2) stdout().write(readFileSync(args[2], "utf8"));
}
```

Build the project and pass it a file to read.

```sh
npx tsonic build js
node out/js/start.mjs package.json
```

## Choose an import

An import such as `"node:fs"` uses the installed Tsonic library. If the package is missing, the compiler reports `LINK07`. Installing Node type declarations alone does not supply a `node:` module.

On the JavaScript target, a bare import such as `"fs"` selects Node's own module. The JavaScript target reads its TypeScript declarations. Its signatures can differ from the Tsonic library's signatures. Both forms can appear in one project.

## Available modules

The scope pages list the implemented declarations, including their argument types and ownership requirements. Some Node APIs have no Tsonic wrapper.

| Area | Module names after `node:` |
| --- | --- |
| Files and paths | `fs`, `fs/promises`, `path`, `path/posix`, `path/win32` |
| Buffers and streams | `buffer`, `string_decoder`, `stream`, `stream/consumers`, `stream/promises` |
| Terminal input and output | `console`, `readline`, `readline/promises`, `tty` |
| Events and timing | `events`, `timers`, `timers/promises`, `perf_hooks` |
| Processes and workers | `os`, `process`, `child_process`, `worker_threads` |
| Networking | `dns`, `dns/promises`, `net`, `dgram`, `tls`, `http`, `https`, `http2` |
| Data and utilities | `assert`, `assert/strict`, `crypto`, `querystring`, `url`, `util`, `zlib` |

See the [main scope](docs/scope.md), [host modules](docs/scope/host.md), [input and output](docs/scope/io.md) and [networking](docs/scope/net.md). The [design](docs/HLD.md) explains how the library maps these APIs to the host platform.

## Run the tests

In this package, run `npm ci --ignore-scripts` and install the compiler with `npm install --no-save tsonic @tsonic/javascript`. Run `npm test`. The tests compare the scope pages with the public declarations, build each program in `contract/cases` as a separate client, run it and compare its output with the expected result.

The tests use `tsonic build js`. To use a local JavaScript build instead, set `TSONIC_JS` to the absolute path of its `dist/start.mjs` file. For the full use check, put built `tsonic` and `tsonic-js` checkouts beside this repository, or set `TSONIC_ROOT` to the compiler checkout and `TSONIC_USES` to the JavaScript checkout’s `test/support/uses.mjs`.

## License

See [LICENSE](LICENSE).
