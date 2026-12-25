# What .NET and Mojo can offer: path, os, process, crypto

These are feasible routes, not tested ports. Supported: .NET NativeAOT on Linux, macOS and Windows; Mojo on Linux x86-64. Names are prefixed `libc:`, `POSIX:`, `Linux:`, `Win32:`, `OpenSSL:`; Win32 is not called in this part. A macro or struct layout that interop cannot express (`S_IS*`, `struct stat` times, `stdout`/`stderr`) goes into one small native shim. Each target uses native path operations where they meet the common contract. The rows marked common specify results, without requiring a shared implementation. `mkdir` and `mkdtemp` use exclusive creation, with no existence check before it.

## node:path

| Export | .NET | Mojo | Note |
| --- | --- | --- | --- |
| `basename(path)`, `basename(path, suffix)` | common | common | equal path and suffix gives empty |
| `dirname(path)` | common | common | root stays root; bare name gives `.` |
| `extname(path)` | common | common | Node dot rules |
| `isAbsolute(path)` | common | common | OS roots, including drives and UNC |
| `join(a, …)` (rest parameter) | common | common | later absolute stays a segment |
| `normalize(path)` | common | common | lexical only; an absolute path stays absolute |
| `relative(from, to)` | common + `Environment.CurrentDirectory` | common + `POSIX:getcwd` | equal is empty; different drives give target |
| `resolve(a, …)` (rest parameter) | common + `Environment.CurrentDirectory` | common + `POSIX:getcwd` | right to left; no links; Windows also needs the directory of each drive |
| `sep()` | OS constant | OS constant | separator of the running system |

## node:os

| Export | .NET | Mojo | Note |
| --- | --- | --- | --- |
| `EOL()` | OS constant | OS constant | LF or CRLF |
| `arch()` | `RuntimeInformation.ProcessArchitecture` | target constant | map to `x64`, `ia32`, `arm64` |
| `availableParallelism()` | `Environment.ProcessorCount` | `Linux:sched_getaffinity`, fallback `libc:sysconf(_SC_NPROCESSORS_ONLN)` | positive estimate |
| `homedir()` | `Environment.GetFolderPath(UserProfile)` | `libc:getenv(HOME)`, fallback `POSIX:getpwuid_r` | environment first |
| `hostname()` | `Dns.GetHostName` | `POSIX:gethostname` | raw name, no lookup |
| `platform()` | `OperatingSystem.IsWindows/IsLinux/IsMacOS` | target OS constant | `linux`, `darwin`, `win32` |
| `tmpdir()` | `Path.GetTempPath` | `libc:getenv` in Node order, then `/tmp` | trim trailing separator |

## node:process

| Export | .NET | Mojo | Note |
| --- | --- | --- | --- |
| `WriteStream.write(text)` | `Console.Out` or `Console.Error`, UTF-8 | native shim with `libc:fwrite` | no newline; UTF-8 on Windows |
| `argv()` | `Environment.ProcessPath` twice, then argument tail | entry args; program twice, then args | no `Win32:GetCommandLineW` |
| `cwd()` | `Environment.CurrentDirectory` | `POSIX:getcwd` | UTF-8 text |
| `env(name)` | `Environment.GetEnvironmentVariable` | `libc:getenv` | missing is null; node-js own-key in `process.mjs` |
| `exit(code)` | `Environment.Exit` | `libc:exit` | only on the first thread, checked before the call; never returns |
| `pid()` | `Environment.ProcessId` | `POSIX:getpid` | int32 |
| `platform()` | as `os.platform()` | target OS constant | same Node names |
| `stderr()` | `Console.Error` | native shim to `stderr` | shared with `WriteStream` |
| `stdout()` | `Console.Out` | native shim to `stdout` | shared with `WriteStream` |

## node:crypto

| Export | .NET | Mojo | Note |
| --- | --- | --- | --- |
| `hash` | `IncrementalHash`; finalize once; `Convert.ToHexStringLower`; dispose | `OpenSSL:EVP_Digest` | fixed list; lowercase hex; an algorithm that the installed library refuses is an error |
| `randomBytes(count)` | `RandomNumberGenerator.GetBytes` | `OpenSSL:RAND_bytes`, success is exactly 1 | 0 to 2147483647, checked before the call |
| `randomUUID()` | `Guid.NewGuid`, format D, lowercase | `OpenSSL:RAND_bytes`; set version 4 and variant; format lowercase | 8-4-4-4-12 |

## node:fs

| Export | .NET (NativeAOT) | Mojo | Fits |
| --- | --- | --- | --- |
| `MakeDirectoryOptions` | plain class | plain struct | yes |
| `RmOptions` | plain class | plain struct | yes |
| `Stats` | native shim: libc `stat`/`lstat` or Win32 `GetFileInformationByHandleEx`; `S_IS*` and time fields in shim | C ABI: libc `stat`/`lstat`; Linux `st_mtim`; shim for `S_IS*` | with work — macros are not functions; time fields vary; copy at construction |
| `appendFileSync` | `FileStream` append, UTF-8 without BOM | libc `fopen` append, `fwrite` loop, `fclose` | with work — errors and partial writes |
| `copyFileSync` | `File.Copy(from, to, true)` | libc `open`, `read`, `write` loop, `close` | with work — partial I/O and errors |
| `existsSync` | shim of `statSync`; false on any error; not `File.Exists`, which is true for a link without its target | libc `stat`; false on any error | with work — follows links |
| `lstatSync` | native shim `lstat`; Win32 open with reparse point, no follow | libc `lstat` | with work — exact metadata |
| `mkdirSync` (with or without options) | shim: Win32 `CreateDirectoryW` or libc `mkdir`; exclusive, parent loop | libc `mkdir`; exclusive, parent loop | with work — `Directory.CreateDirectory` creates parents and succeeds if exists |
| `mkdtempSync` | exclusive `CreateDirectoryW`/`mkdir` retry loop; prefix may be a path | POSIX `mkdtemp` or exclusive `mkdir` loop; prefix may be a path | with work — no temp-dir substitution |
| `readFileSync` (bytes or utf8) | `File.ReadAllBytes`; text: explicit UTF-8 decode, keep BOM; not `File.ReadAllText` | libc `open`, `fstat`, `read` loop, `close`; explicit UTF-8 decode, keep BOM | with work — binary mode, partial reads, BOM |
| `readdirSync` | `Directory.EnumerateFileSystemEntries`, `Path.GetFileName` | POSIX `opendir`, `readdir`, `closedir`; skip `.` and `..` | with work — names only, any order |
| `realpathSync` | Win32 `GetFinalPathNameByHandleW` or libc `realpath` via shim; not `ResolveLinkTarget` alone | POSIX `realpath`; Win32 only via shim | with work — parent links and Windows case |
| `renameSync` | `MoveFileExW` without `MOVEFILE_COPY_ALLOWED`, or libc `rename` via shim; not `File.Move` | libc `rename`; no copy | with work — no cross-volume copy; folder rules |
| `rmSync` (with or without options) | shim `DeleteFileW`/`RemoveDirectoryW` or libc `unlink`/`rmdir`; walk without following links | libc `unlink`, `rmdir`; recursive walk; no link follow | with work — force, recursive, symlinks |
| `statSync` | native shim: libc `stat` or Win32 `GetFileInformationByHandleEx`; follows links; macros in shim | libc `stat`; `S_IS*` shim | with work — exact metadata |
| `symlinkSync` | Win32 `CreateSymbolicLinkW` or libc `symlink`; kind from target; privilege | POSIX `symlink`; Win32 only via shim | with work — Windows kind and privilege |
| `unlinkSync` | shim `DeleteFileW` or libc `unlink`; not `File.Delete` | libc `unlink` | with work — missing path must be an OS error |
| `writeFileSync` (text or bytes) | `File.WriteAllBytes`; text as UTF-8 without BOM | libc `open` create/truncate, `write` loop, `close`; no BOM | with work — binary mode and partial writes |

## node:fs/promises

All tasks use real async scheduling off the caller task thread, close handles before completion, retain `owned<uint8[]>` until done, and map errors as `node:fs`.

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `copyFile` | `FileStream` async copy; overwrite; close | worker: libc `open`, `read`, `write`, `close` | with work — actual offload, not caller blocking |
| `mkdir` | worker: native exclusive `CreateDirectoryW`/`mkdir`, as Sync | worker: libc `mkdir`, as Sync | with work — same rules as `mkdirSync` |
| `mkdtemp` | worker: exclusive retry loop, as Sync | worker: POSIX `mkdtemp` or `mkdir` loop | with work — prefix is a path prefix |
| `readFile` | `File.ReadAllBytesAsync`; explicit UTF-8 decode, keep BOM | worker: libc `open`, `fstat`, `read`, `close`; owned bytes | with work — binary mode and BOM |
| `readdir` | worker: `Directory.EnumerateFileSystemEntries`; names only | worker: POSIX `opendir`, `readdir`, `closedir` | with work — no full paths, no `.` or `..` |
| `rename` | worker: `MoveFileExW` or libc `rename` via shim | worker: libc `rename` | with work — no cross-volume copy; EXDEV |
| `rm` | worker: shim `DeleteFileW`/`RemoveDirectoryW`; no link follow | worker: libc `unlink`, `rmdir`; no link follow | with work — force and recursive |
| `stat` | worker: native shim `stat`; exact int64 size, float64 mtimeMs | worker: libc `stat`; `S_IS*` shim | with work — exact metadata and link follow |
| `writeFile` | `FileStream` async write; bytes or UTF-8 without BOM; close | worker: libc `open`, `write`, `close`; owned bytes | with work — no BOM and partial writes |
| `unlink` | worker: shim `DeleteFileW` or libc `unlink`; missing is an error | worker: libc `unlink` | with work — OS error for missing |

## node:timers/promises

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `setTimeout(milliseconds)` | `Task.Delay` | the timer of its task runtime, never a blocking `nanosleep` on the thread of the caller | with work — 0 to 2147483647 ms on every platform, a larger number is an error in the task; the exact time is not promised |

## Removed

- `exitCode()` and `exitCode(code)` of `node:process`: Mojo cannot read or set the code without exiting. `exit(code)` remains.
- `chdir`, `createHash` and `node:child_process`: removed after review. `child_process` needs pipes, signals and start-failure semantics that are not shared safely.
- Not used as routes: `Path.Combine`, `Path.IsPathFullyQualified`, and POSIX `basename`/`dirname` (they can mutate the input buffer).

## What every platform has to do

- Paths: use common Tsonic code per OS, not platform path helpers. Include `basename("a", "a")` as empty, a later absolute segment in `join`, equal paths in `relative`, and Windows drive-relative and rooted inputs.
- Errors: take the Node code from the structured OS error, never from the end of a message, and prefix the text with the code and a colon. The promised codes are the table in section 4 of the design, for functions with and without `Sync`.
- Stats: keep exact int64 size and refuse a size above 9007199254740991; `mtimeMs` is float64 milliseconds, keeping the file system fraction and using zero when none exists; `stat` follows links and `lstat` does not; `S_IS*` are macros and need the shim.
- `mkdir`: create exclusively with `mkdir`/`CreateDirectoryW` and no existence check before it; recursive accepts an existing directory; non-recursive throws EEXIST.
- `mkdtemp`: treat the supplied prefix as a path prefix, create exclusively with retry, and never substitute the temp directory.
- Read: use binary mode, handle partial reads, decode UTF-8 explicitly and keep a BOM; accept only `utf8` and throw for other encodings.
- Write and append: text is UTF-8 without BOM, bytes are binary, handle partial writes and close every handle.
- `readdir`: return entry names only, in any order, without `.` or `..` and without full paths.
- `rm`: require recursive for a directory, honor force, and never traverse a directory symbolic link.
- `unlink`: return the OS error for a missing path; do not use `File.Delete`, which succeeds when missing.
- `rename`: use the OS rename, never a cross-volume copy, replace an existing file, fail with EXDEV or the platform equivalent, and fail when the target is a non-empty directory.
- `realpath`: resolve all links including parent links, return an absolute path, and let Windows letter case follow the file system.
- `symlink`: create a symbolic link; on Windows choose the kind from the target and report the required privilege failure.
- `existsSync`: return false without throwing for a missing path, an invalid path or a path without permission.
- Promises: every task runs off the caller task thread, completes only after closing handles, keeps owned bytes alive, and reports the same codes as the sync function.
- Timers: compare the range before the platform is called.
- A Windows API name alone is not evidence for a Mojo build; Mojo on Windows is claimed only with C ABI imports and tests.
