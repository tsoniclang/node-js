# What .NET and Mojo can offer

Draft of DeepSeek V4.1 (1214), to be decided by the reviewers. A function that one platform cannot offer is not in the library. `C:` is a function of the C library.

## node:path

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `basename(path)` and `basename(path, suffix)` | `Path.GetFileName(path)`; for the suffix, `String.EndsWith` and `String.Remove` | `C:basename` from `libgen.h`; suffix removal in Mojo code | with work — trailing separators, empty input and suffix rules differ |
| `dirname(path)` | `Path.GetDirectoryName(path)` | `C:dirname` from `libgen.h` | with work — root paths and bare names differ, for example empty versus `.` |
| `extname(path)` | `Path.GetExtension(path)` | `C:strrchr` on the last segment | with work — leading-dot and trailing-dot rules differ |
| `isAbsolute(path)` | `Path.IsPathFullyQualified(path)` | own check of the first byte; no C function | with work — Windows rooted paths, drive rules and UNC names need explicit handling |
| `join(a, …)` with 1 to 8 inputs | `Path.Combine(...)`, then own lexical normalization | own concatenation and lexical normalization; no C function | with work — `Path.Combine` discards earlier parts on a rooted later input and does not normalize `..` |
| `normalize(path)` | own lexical normalization; `Path.GetFullPath` alone makes the path absolute | own lexical pass over segments; no C function | with work — no base-library call keeps a relative path relative and lexical only |
| `relative(from, to)` | `Path.GetRelativePath(from, to)` | `C:getcwd` plus own lexical comparison | with work — equal paths give `.` in .NET and empty in Node; Windows drives differ |
| `resolve(a, …)` with 1 to 8 inputs | `Path.GetFullPath(Path.Combine(...))` applied right to left | `C:getcwd` plus own join and lexical normalization | with work — the right-to-left reset and Windows drive or UNC rules need explicit code |
| `sep()` | `Path.DirectorySeparatorChar.ToString()` | the constant `/` on POSIX | yes |

## node:os

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `EOL()` | `Environment.NewLine` | the POSIX line feed constant | yes |
| `arch()` | `RuntimeInformation.ProcessArchitecture`, mapped to Node names | `C:uname` on the `machine` field, mapped to Node names | with work — Node names such as `x64`, `ia32` and `arm64` differ from platform architecture names |
| `availableParallelism()` | `Environment.ProcessorCount` | `C:sched_getaffinity` on Linux or `C:sysconf(_SC_NPROCESSORS_ONLN)` | with work — affinity and cgroup limits need to match Node's available count |
| `homedir()` | `Environment.GetFolderPath(Environment.SpecialFolder.UserProfile)` | `C:getenv` for `HOME`, with `C:getpwuid_r` as fallback | with work — environment precedence and the Windows profile rule differ |
| `hostname()` | `Dns.GetHostName()` | `C:gethostname` | yes |
| `platform()` | `OperatingSystem.IsWindows`, `IsLinux`, `IsMacOS` and `IsFreeBSD`, mapped to Node names | `C:uname` on the `sysname` field, mapped to Node names | with work — Node names such as `darwin` and `win32` are not system names |
| `tmpdir()` | `Path.GetTempPath()` | `C:getenv` for the temp variables, then `/tmp` | with work — Node's variable order and absence of a trailing separator differ |

## node:process

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `WriteStream` with `write(text: string): void` | `Console.Out` and `Console.Error`; `TextWriter.Write(string)`; the class wraps one writer | `C: fwrite` to `stdout` or `stderr`; the class wraps one stream | with work — UTF-8 output must be set on Windows |
| `argv(): string[]` | `Environment.GetCommandLineArgs()` | `C: main` arguments (`argc`, `argv`); `C: GetCommandLineW` on Windows | with work — first entries and text encoding differ |
| `chdir(path: string): void` | `Directory.SetCurrentDirectory(string)` | `C: chdir` on POSIX; `C: _wchdir` on Windows | with work — Windows needs a UTF-16 path |
| `cwd(): string` | `Environment.CurrentDirectory` or `Directory.GetCurrentDirectory()` | `C: getcwd` on POSIX; `C: _wgetcwd` on Windows | with work — buffer and Windows UTF-16 conversion |
| `env(name: string): string \| null` | `Environment.GetEnvironmentVariable(string)` | `C: getenv` on POSIX; `C: _wgetenv` on Windows | with work — Windows names are case-insensitive and values need UTF-16 conversion |
| `exit(code: int32): never` | `Environment.Exit(int)` | `C: exit` | yes |
| `exitCode(): int32 \| null` and `exitCode(code: int32): void` | `Environment.ExitCode`; getter cannot tell unset from `0` | no portable call to read or set the exit code before exit; `C: exit` terminates | no — Mojo has no call to read or set the value without terminating |
| `pid(): int32` | `Environment.ProcessId` | `C: getpid` on POSIX; `C: GetCurrentProcessId` on Windows | yes |
| `platform(): string` | `OperatingSystem.IsWindows`, `OperatingSystem.IsLinux`, `OperatingSystem.IsMacOS`, `OperatingSystem.IsFreeBSD`, `RuntimeInformation.IsOSPlatform` | `C: uname` on POSIX; `C: RtlGetVersion` on Windows | with work — must map to the Node names |
| `stderr(): WriteStream` | `Console.Error` | `C: fwrite` to `stderr` | with work — UTF-8 output must be set on Windows |
| `stdout(): WriteStream` | `Console.Out` | `C: fwrite` to `stdout` | with work — UTF-8 output must be set on Windows |

## node:child_process

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `SpawnSyncReturns` with `status: int32 \| null`, `stdout: string`, `stderr: string` | `Process.ExitCode`, `Process.StandardOutput.ReadToEnd()`, `Process.StandardError.ReadToEnd()`; the class holds copies | `C: waitpid` status on POSIX; `C: GetExitCodeProcess` on Windows; pipe reads for output | with work — signal status is null and text must be decoded as UTF-8 |
| `spawnSync(command: string, args: string[]): SpawnSyncReturns` | `ProcessStartInfo` with `UseShellExecute=false`, `ArgumentList`, `RedirectStandardOutput=true`, `RedirectStandardError=true`; `Process.Start`, `StandardOutput.ReadToEnd`, `StandardError.ReadToEnd`, `WaitForExit` | `C: fork`, `C: execvp`, `C: pipe`, `C: dup2`, `C: waitpid` on POSIX; `C: CreateProcessW`, `C: CreatePipe`, `C: WaitForSingleObject`, `C: ReadFile`, `C: GetExitCodeProcess` on Windows | with work — several calls, no shell, decoding and signal status |

## node:fs

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `MakeDirectoryOptions` — `recursive: boolean \| null` | plain class, no platform call | plain struct, no platform call | yes |
| `RmOptions` — `force: boolean \| null`, `recursive: boolean \| null` | plain class, no platform call | plain struct, no platform call | yes |
| `Stats` — `size`, `mtimeMs`, `isFile()`, `isDirectory()`, `isSymbolicLink()` | `FileInfo`, `DirectoryInfo`, `File.GetAttributes`, `FileSystemInfo.LinkTarget`, `Length`, `LastWriteTimeUtc` | C:`stat` and C:`lstat`, `st_size`, `st_mtim`, `S_ISREG`, `S_ISDIR`, `S_ISLNK` | with work — `mtimeMs` is a fraction and the values are copied at construction |
| `appendFileSync(path, data)` | `File.AppendAllText` | C:`fopen` in append mode, C:`fwrite`, C:`fclose` | yes |
| `copyFileSync(from, to)` | `File.Copy(from, to, true)` | C:`open`, C:`read`, C:`write`, C:`close` | with work — several calls in Mojo and no single copy function |
| `existsSync(path)` | `File.Exists` or `Directory.Exists` | C:`stat` | yes |
| `lstatSync(path)` | `FileInfo`, `DirectoryInfo`, `File.GetAttributes`, `FileSystemInfo.LinkTarget` | C:`lstat` | with work — the link target needs a second read in .NET |
| `mkdirSync(path)` and `mkdirSync(path, options)` | `Directory.CreateDirectory`, `Directory.Exists` | C:`mkdir`, repeated for each missing parent when recursive | with work — the non-recursive exists check and the parents in Mojo |
| `mkdtempSync(prefix)` | `Path.GetTempPath`, `Path.GetRandomFileName`, `Directory.CreateDirectory` | C:`mkdtemp` | with work — a random name and a retry loop in .NET |
| `readFileSync(path)` and `readFileSync(path, encoding)` | `File.ReadAllBytes`, `File.ReadAllText` | C:`open`, C:`fstat`, C:`read`, C:`close` | yes |
| `readdirSync(path)` | `Directory.GetFileSystemEntries`, `Path.GetFileName` | C:`opendir`, C:`readdir`, C:`closedir` | yes |
| `realpathSync(path)` | `File.ResolveLinkTarget`, `Directory.ResolveLinkTarget`, `Path.GetFullPath` | C:`realpath` | with work — two .NET calls for file and folder and a final absolute name |
| `renameSync(from, to)` | `File.Move(from, to, true)`, `Directory.Move` | C:`rename` | with work — files and folders differ in .NET and overwrite is not allowed for folders |
| `rmSync(path)` and `rmSync(path, options)` | `File.Delete`, `Directory.Delete(path, true)`, `Directory.Exists` | C:`unlink`, C:`rmdir`, a walk for recursive | with work — the recursive walk and force in Mojo |
| `statSync(path)` | `FileInfo`, `DirectoryInfo`, `File.GetAttributes`, `Length`, `LastWriteTimeUtc` | C:`stat` | with work — `mtimeMs` is a fraction |
| `symlinkSync(target, path)` | `File.CreateSymbolicLink`, `Directory.CreateSymbolicLink` | C:`symlink` | with work — the file or folder kind must be chosen and Windows needs the privilege |
| `unlinkSync(path)` | `File.Delete` | C:`unlink` | yes |
| `writeFileSync(path, data)` with text or bytes | `File.WriteAllText`, `File.WriteAllBytes` | C:`open`, C:`write`, C:`close` | yes |

## node:crypto

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `Hash` | `IncrementalHash`; `AppendData` for `update`; `GetHashAndReset` for `digest`; `Encoding.UTF8.GetBytes` for text; `Convert.ToHexString` and `Convert.ToBase64String` | C: OpenSSL `EVP_MD_CTX_new`, `EVP_DigestUpdate`, `EVP_DigestFinal_ex` | yes |
| `createHash` | `IncrementalHash.CreateHash(new HashAlgorithmName(algorithm))` | C: OpenSSL `EVP_get_digestbyname`, `EVP_MD_CTX_new` | with work: algorithm names map to a platform digest |
| `hash` | `IncrementalHash.CreateHash`, `AppendData`, `GetHashAndReset`, `Convert.ToHexString(...).ToLowerInvariant()` | C: OpenSSL `EVP_Digest` | with work: algorithm names map to a platform digest and hex is lowercase |
| `randomBytes` | `RandomNumberGenerator.GetBytes(int)` | C: OpenSSL `RAND_bytes` or `getrandom` | yes |
| `randomUUID` | `Guid.NewGuid().ToString` with format D | C: `getrandom` and format the 16 bytes as UUID text | yes |

## node:fs/promises

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `copyFile` | `File.Copy(from, to, true)` | C: `fopen`, `fread`, `fwrite`, `fclose` | with work: overwrite and file metadata differ |
| `mkdir` | `Directory.Exists`, `Directory.CreateDirectory` | C: `mkdir`, `stat` | with work: an existing directory must fail unless recursive is true |
| `mkdtemp` | `Path.GetDirectoryName`, `Path.GetFileName`, `Path.GetRandomFileName`, `Directory.CreateDirectory` | C: `mkdtemp` | with work: prefix may contain a path, not only a name |
| `readFile` | `File.ReadAllBytes`, `Encoding.UTF8.GetString` | C: `fopen`, `fread`, `fclose` | with work: only utf8 is accepted and a byte order mark must remain |
| `readdir` | `Directory.EnumerateFileSystemEntries`, `Path.GetFileName` | C: `opendir`, `readdir`, `closedir` | with work: .NET returns full paths, so names must be cut out |
| `rename` | `File.Move(from, to, true)`, `Directory.Move(from, to)` | C: `rename` | with work: files and directories need different .NET calls and overwrite rules differ |
| `rm` | `File.Delete`, `Directory.Delete(path, true)`, `File.GetAttributes` | C: `remove`, `unlink`, `rmdir` and a recursive walk | with work: force and recursive are not direct options |
| `stat` | `FileInfo`, `DirectoryInfo`, `File.GetAttributes`, `FileSystemInfo.LastWriteTimeUtc`, `FileInfo.Length` | C: `stat`, `lstat` | with work: symlink state and the time fraction differ |
| `writeFile` | `File.WriteAllText(path, data, new UTF8Encoding(false))`, `File.WriteAllBytes` | C: `fopen`, `fwrite`, `fclose` | with work: `Slice<uint8>` may need a copy and text must have no byte order mark |
| `unlink` | `File.Delete` | C: `unlink` | yes |

## node:timers/promises

| Export | .NET | Mojo | Fits |
| --- | --- | --- | --- |
| `setTimeout` | `Task.Delay(TimeSpan.FromMilliseconds(...))` | C: `nanosleep` | yes |

## Removed

`exitCode()` and `exitCode(code)` of `node:process`: Mojo has no way to set the result of a program that is still running. `exit(code)` is there.

## What every platform has to do

### path and os

- `basename`: should every platform follow the path rules of the system it runs on, ignore trailing separators, return an empty text for an empty input, and remove a suffix only when the remaining name is not empty, as Node does.
- `dirname`: should it follow the path rules of the system and return `.` for a bare name and the root itself for a root path, as Node does.
- `extname`: should leading dots and a trailing dot follow Node's rules rather than the extension helper of the platform.
- `isAbsolute`: should each platform apply its own root rules, including Windows drive and UNC rules, and nothing else, as Node does.
- `join`: should it only concatenate inputs and normalize lexically, so a later absolute input stays a segment instead of replacing the result, as in Node.
- `normalize`: should it be lexical only, keep a relative input relative, and never touch the file system or resolve symbolic links.
- `relative`: should equal paths give an empty text, and should paths on different Windows drives give the target path, as Node does.
- `resolve`: should it work right to left from the current directory, stop at the first absolute input, and resolve no symbolic links.
- `sep`: should it return the separator of the system that runs the program.
- `EOL`: should it return the line ending of the system that runs the program.
- `arch`: should every platform return Node's exact names such as `x64`, `ia32` and `arm64`, mapped from its own architecture name.
- `availableParallelism`: should it count the processors available to the process, including affinity and cgroup limits, rather than all processors of the machine.
- `homedir`: should it use the user's home from the environment first and the account database as fallback, and match Node's Windows profile rule.
- `hostname`: should it be the raw system host name with no DNS lookup and no domain suffix.
- `platform`: should every platform return Node's exact names such as `linux`, `darwin`, `win32` and `freebsd`, rather than its own system name.
- `tmpdir`: should it check the same environment variables in the same order as Node and return a path without a trailing separator.

### process and child_process

- `argv()`: Every platform should return the executable path, the entry script path, then the program arguments, even when the platform supplies only one command line.
- `platform()`: Every platform should return the Node names such as `win32`, `darwin` and `linux`, not its own names.
- `exit(code)`: Every platform should terminate at once with that code and not return to the caller.
- `env(name)`: Every platform should use the platform's name matching (case-insensitive on Windows) and return the value as text, or null when it is missing.
- `spawnSync(command, args)`: Every platform should start the command directly with its argument list, never through a shell, and throw an error whose text begins with the Node code when it cannot start.
- `SpawnSyncReturns.status`: Every platform should return null when the child ends by a signal and the exit code when it exits normally.
- `SpawnSyncReturns.stdout` and `.stderr`: Every platform should decode the child's output as UTF-8 text.
- `stdout()` and `stderr()` with `WriteStream.write`: Every platform should write the text as UTF-8 to the process's standard output or standard error without adding a newline.

### fs

- Error texts: every platform throws an `Error` whose text begins with the Node code and a colon (`ENOENT: …`), so cases compare only the code.
- `mtimeMs`: every platform returns the last modification time as a float64 count of milliseconds and keeps the fraction that the file system gives.
- `readdirSync`: every platform returns the names in any order, so no case depends on the order.
- `readFileSync(path, encoding)`: every platform accepts `utf8` and throws for any other text.
- `existsSync`: every platform returns false, and does not throw, for a missing path, an invalid path and a path without permission.
- `mkdirSync` recursive: every platform returns without error when the folder exists with `recursive` true, and throws the EEXIST code with `recursive` false.
- `mkdtempSync`: every platform creates a new folder below the temp directory with the given prefix and returns its absolute path.
- `rmSync` force: every platform ignores a missing path with `force` true and throws the ENOENT code without it.
- `copyFileSync`: every platform copies only the contents, overwrites the destination, and leaves the metadata of the new file to the system.
- `renameSync`: every platform replaces an existing destination file, fails when the destination is a non-empty folder, and moves a folder only within one system.
- `symlinkSync`: every platform creates a symbolic link; on Windows the kind comes from the target and the call needs the privilege.
- `Stats` on a link: every platform lets `statSync` follow the link and `lstatSync` not, and `isSymbolicLink()` is true only for the link itself.
- `unlinkSync` on a folder: every platform throws an `Error`; the code can differ between systems (EISDIR or EPERM), so cases check only that it throws.
- `realpathSync`: every platform resolves all links and returns an absolute path; on Windows the letter case follows the file system.

### crypto, fs/promises and timers/promises

- **Error codes.** Every failing function should prefix its error text with the same Node code (`ENOENT`, `EEXIST`, `EISDIR`, `ENOTDIR`, `EACCES`, `ERR_INVALID_ARG_VALUE`) and a colon, mapping the platform error to that code.
- **Paths.** Every path input should use the path rules of the system on which the program runs.
- **Hash algorithms.** `createHash` and `hash` should accept the same set of algorithm names on every platform and fail with the same error for a name that the platform cannot provide.
- **Digest encoding.** `Hash.digest` and `hash` should produce lowercase hex for `hex`, standard base64 for `base64`, and fail for any other encoding text.
- **randomBytes.** `randomBytes` should return bytes from the platform's cryptographic random source and fail if that source is unavailable.
- **randomUUID.** `randomUUID` should return a lowercase version 4 UUID with hyphens in the 8-4-4-4-12 form on every platform.
- **copyFile.** `copyFile` should overwrite an existing destination by default, as Node does, and fail only when the source or destination cannot be accessed.
- **mkdir.** `mkdir` should fail when the directory already exists unless `recursive` is true, and with `recursive` true it should succeed when the directory exists.
- **mkdtemp.** `mkdtemp` should treat `prefix` as a path prefix and append six random characters, creating the directory in the parent named by the prefix.
- **readFile.** `readFile` with `utf8` should decode as UTF-8 and keep a byte order mark in the returned text.
- **readdir.** `readdir` should return entry names only, without a fixed order.
- **rename.** `rename` should replace an existing file at the destination and should fail when a directory replaces a non-empty directory.
- **rm.** `rm` should require `recursive` for a non-empty directory, ignore a missing path when `force` is true, and fail when `force` is false.
- **stat.** `stat` should follow a symbolic link and report the target, and `mtimeMs` should be milliseconds since the Unix epoch as a float64, with the fractional part kept when the platform stores it and zero when it does not.
- **writeFile.** `writeFile` with a string should write UTF-8 without a byte order mark.
- **unlink.** `unlink` should remove a file and fail when the path is missing or is a directory.
- **setTimeout.** `setTimeout` should wait at least the requested number of milliseconds on the platform's monotonic clock and then complete the task.
