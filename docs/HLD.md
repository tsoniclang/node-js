# The installed Node library

A Tsonic program imports `node:fs` to use the installed library. Its absence
is LINK07. On JavaScript, `"fs"` denotes Node itself. A wrapper imports that
module directly. The target neither chooses this package nor rewrites its API.
See Tsonic parts 13, 14 and 16.

A program can change target by installing another implementation of the same
library version. Names, types, ownership, failure points and specified behavior
stay the same. File names, clocks, available algorithms, networking conditions,
scheduling and other unspecified host details follow the platform. No target
emulates a second runtime.

## Public surface

[Scope](scope.md) lists the implemented starting point. [The common design](design.md)
and these module documents specify the expansion. The documents add to the
starting point or explicitly replace a signature. Overlapping unchanged
declarations denote the same operation. Each implemented group moves into
the checked scope. A proposed signature alone makes no availability claim.

| Owner | Modules and detailed interfaces |
| --- | --- |
| Host | [path, path/posix, path/win32](host/path.md), [os](host/os.md), [process](host/process.md), [child_process](host/child_process.md), [worker_threads](host/worker_threads.md) |
| Host | [crypto](host/crypto.md), [url](host/url.md), [querystring](host/querystring.md), [assert, assert/strict](host/assert.md), [util](host/util.md), [util/types](host/util-types.md), [perf_hooks](host/perf_hooks.md), [console](host/console.md) |
| Input and output | [fs, fs/promises](io/fs.md), [buffer](io/buffer.md), [string_decoder](io/string_decoder.md), [events](io/events.md), [stream and stream/consumers, stream/promises, stream/web](io/stream.md) |
| Input and output | [readline, readline/promises](io/readline.md), [timers, timers/promises](io/timers.md), [tty](io/tty.md), [zlib](io/zlib.md) |
| Network | [net](net/net.md), [tls](net/tls.md), [http](net/http.md), [https](net/https.md), [http2](net/http2.md), [dns, dns/promises](net/dns.md), [dgram](net/dgram.md) |

[Modules outside the portable library](scope.md#boundary-of-the-portable-library) are listed with their reasons.

## Delivery and evidence

Each group has a separate worktree. The web group owns the independent
`globals-js` package. A worker changes its assigned files only. Up to four
workers run via pi with DeepSeek v4.1 Flash 1214 at high effort. The integrator
reviews the designs, actual diffs, necessity and public boundaries, resolves
dependencies, runs the cases on complete groups and integrates accepted commits.
A missing language or reader feature goes to its owner with a minimal example.
Design changes precede dependent code and require review. The compiler used
for the last run is the final JavaScript build.
