# The installed Node library

A Tsonic program imports `node:fs` to use the installed library. Its absence
is LINK07. On JavaScript, `"fs"` denotes Node itself. A wrapper imports that
module directly. The target neither chooses this package nor rewrites its API.
See Tsonic parts 13, 14 and 16.

A program can change target by installing another implementation of the same
library version for the modules it offers. Names, types, ownership, failure points and specified behavior
stay the same. File names, clocks, available algorithms, networking conditions,
scheduling and other unspecified host details follow the platform. No target
emulates a second runtime.

## Public surface

[Scope](scope.md) and its group pages define the checked declarations.
[The common design](design.md) gives the portability and error rules.
The module pages specify behavior, implementation boundaries and test
requirements. A target can omit an operation only as specified by F5.

| Owner | Modules and detailed interfaces |
| --- | --- |
| Host | [path, path/posix, path/win32](host/path.md), [os](host/os.md), [process](host/process.md), [child_process](host/child_process.md), [worker_threads](host/worker_threads.md) |
| Host | [crypto](host/crypto.md), [url](host/url.md), [querystring](host/querystring.md), [assert, assert/strict](host/assert.md), [util](host/util.md), [perf_hooks](host/perf_hooks.md), [console](host/console.md) |
| Input and output | [fs, fs/promises](io/fs.md), [buffer](io/buffer.md), [string_decoder](io/string_decoder.md), [events](io/events.md), [stream, stream/consumers, stream/promises](io/stream.md) |
| Input and output | [readline, readline/promises](io/readline.md), [timers, timers/promises](io/timers.md), [tty](io/tty.md), [zlib](io/zlib.md) |
| Network | [net](net/net.md), [tls](net/tls.md), [http](net/http.md), [https](net/https.md), [http2](net/http2.md), [dns, dns/promises](net/dns.md), [dgram](net/dgram.md) |

## Excluded Node modules

These decisions apply to the portable library on every target. A missing implementation of a covered operation remains work for that target.

| Node 26.13.1 module | Reason |
| --- | --- |
| `sqlite` | The project has no current requirement for the SQLite binding. |
| `test`, `test/reporters` | Compiled programs do not need the Node test runner or its reporters. |
| `vm`, `repl`, `module` | These modules load or execute JavaScript source at run time. |
| `v8`, `inspector`, `inspector/promises`, `trace_events` | These tools inspect or trace the JavaScript engine. |
| `cluster` | Programs can use `child_process`, `worker_threads` and `net` for processes, workers and sockets. |
| `async_hooks`, `diagnostics_channel` | Their resource and message values can have arbitrary JavaScript types. |
| `wasi`, `ffi`, `sea` | WebAssembly hosting, foreign calls and single-executable packaging each require a separate design. |
| `constants`, `domain`, `punycode`, `sys` | These are legacy names and APIs. |
| [`util/types`](host/util-types.md) | JavaScript object identity predicates have no use with Tsonic's typed values. |
| [`stream/web`](io/stream.md#nodestreamweb) | The web streams API belongs to the `js:` library. |

Names beginning with an underscore are private to Node.

## Evidence

`test/scope.mjs` compares declarations and exports in both directions.
`test/run.mjs` builds clients from `contract/cases` against the installed
library and compares their output. Section 6 of the common design specifies
the phase A comparisons between targets and with Node.
