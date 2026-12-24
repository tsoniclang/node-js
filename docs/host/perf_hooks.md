## node:perf_hooks

Product tree:

    src/perf_hooks.ts             public node:perf_hooks
    src/perf_hooks/entries.ts     internal: converts described Node performance entries to PerformanceEntry values
    docs/host/perf_hooks.md

`src/perf_hooks/entries.ts` is listed in `tsonic.json` `internal`. No native file; all operations call described `perf_hooks` declarations over the bare name `"perf_hooks"` and convert Node entry objects in the internal file. The Node classes `PerformanceObserver`/entry list are held privately inside the wrapper classes and never appear in a public signature; `@types/node` gives the observer callback a typed entry-list parameter, so no `Unknown[]` bridge is needed. Task/Promise conversion does not apply: no public operation is asynchronous.

```ts
export class PerformanceEntry {
    constructor(name: string, entryType: string, startTime: float64, duration: float64, detail: string | null);
    readonly name: string;
    readonly entryType: string;
    readonly startTime: float64;
    readonly duration: float64;
    readonly detail: string | null;
}

export class MarkOptions {
    constructor();
    detail: string | null;
}

export class MeasureOptions {
    constructor();
    startMark: string | null;
    endMark: string | null;
    start: float64 | null;
    end: float64 | null;
    duration: float64 | null;
    detail: string | null;
}

export class PerformanceObserverOptions {
    constructor(entryTypes: string[]);
    entryTypes: string[];
    buffered: boolean | null;
}

export class PerformanceObserverEntryList {
    constructor(entries: PerformanceEntry[]);
    getEntries(): PerformanceEntry[];
    getEntriesByType(entryType: string): PerformanceEntry[];
    getEntriesByName(name: string, entryType: string | null): PerformanceEntry[];
}

export class PerformanceObserver {
    constructor(callback: owned<(list: PerformanceObserverEntryList) => void>);
    observe(options: PerformanceObserverOptions): void;
    disconnect(): void;
    takeRecords(): PerformanceEntry[];
}

export class EventLoopUtilization {
    constructor(utilization: float64, active: float64, idle: float64);
    readonly utilization: float64;
    readonly active: float64;
    readonly idle: float64;
}

export class Performance {
    constructor(handle: owned<PerformanceHandle>);
    now(): float64;
    timeOrigin(): float64;
    mark(name: string, options: MarkOptions | null): PerformanceEntry;
    measure(name: string, options: MeasureOptions | null): PerformanceEntry;
    clearMarks(name: string | null): void;
    clearMeasures(name: string | null): void;
    getEntries(): PerformanceEntry[];
    getEntriesByName(name: string, type: string | null): PerformanceEntry[];
    getEntriesByType(type: string): PerformanceEntry[];
    eventLoopUtilization(previous: EventLoopUtilization | null): EventLoopUtilization;
}

export class EventLoopDelay {
    constructor(handle: owned<EventLoopDelayHandle>);
    enabled(): boolean;
    enable(): void;
    disable(): void;
    reset(): void;
    min(): float64;
    max(): float64;
    mean(): float64;
    stddev(): float64;
    percentile(percentile: float64): float64;
}

export function performance(): Performance;
export function monitorEventLoopDelay(resolutionMs: uint32 | null): EventLoopDelay;
export function eventLoopUtilization(previous: EventLoopUtilization | null): EventLoopUtilization;
export function clearMarks(name: string | null): void;
export function clearMeasures(name: string | null): void;
```

### Behavior and contract

- `performance()` returns the `Performance` facade over Node's `perf_hooks.performance`; private constructor, no state created at import. `now()` is monotonic milliseconds as `float64` with sub-millisecond precision, measured from `timeOrigin()`; `timeOrigin()` is the Unix-epoch origin in milliseconds as Node reports it.
- `mark(name, options)` records a mark at `now()` with optional text detail; `options: null` means no detail. `measure(name, options)` records a measure between named marks or direct numeric values; `options: null` means a zero-duration measure starting at `now()`. In `MeasureOptions`, `startMark`/`endMark` and `start`/`end` cannot both be set for the same endpoint; an unknown mark fails with `ERR_INVALID_ARG_VALUE`; a negative or non-finite duration fails with `ERR_OUT_OF_RANGE`; `duration` alone is allowed with `start`/`end` absent. `detail` is copied text or `null`.
- `mark` and `measure` return `PerformanceEntry` values (not subclasses): a mark has `entryType` `"mark"`, `duration` `0` and its detail; a measure has `entryType` `"measure"`, its `duration` and detail. `getEntries` returns copies ordered by start time then insertion order; `getEntriesByName(name, type)` with `type: null` matches any type; `getEntriesByType(type)` returns matches. `clearMarks(null)`/`clearMeasures(null)` clear all of that kind. Returned arrays and entries are copies; later marks do not change them.
- `PerformanceObserver` registers an `owned` typed callback called later with a `PerformanceObserverEntryList` snapshot; no dynamic object or `Unknown` enters the callback. `observe(options)` accepts only entry types `"mark"` and `"measure"`; an empty list or any other type fails with `ERR_INVALID_ARG_VALUE`. `options.entryTypes` is a copied `string[]`; `buffered` null uses Node's default. `takeRecords()` empties the current queue and returns copies. After `disconnect()`, no callback runs and `takeRecords()` returns an empty array. Observing creates no timer until `observe` is called. A callback exception is an uncaught error on the program thread as in Node; the callback has no error return channel.
- `eventLoopUtilization(previous)` returns a value snapshot; with a previous snapshot it computes the interval since it; `null` ignores the previous value. `utilization` is dimensionless in `[0,1]`; `active` and `idle` are milliseconds as `float64`.
- `monitorEventLoopDelay(resolutionMs)` starts Node's event-loop delay histogram; `null` uses Node's default resolution, and a supplied value is passed to Node for validation (`uint32` range is the only wrapper limit). The returned `EventLoopDelay` is a live handle with private constructor: `min()`, `max()`, `mean()`, `stddev()` return current nanoseconds as `float64`, `percentile(p)` returns the current percentile for `p` in `[0,1]` (out-of-range fails with `ERR_OUT_OF_RANGE`), `enabled()` reads whether collection is active, and `enable()`/`disable()`/`reset()` act on the histogram. Reading does not stop monitoring.
- Errors are ordinary `Error` values whose message starts with the Node code. Byte inputs are absent; values are text, numbers or typed value classes.

### Omissions

- `PerformanceMark` and `PerformanceMeasure` subclasses and `PerformanceEntry.toJSON()`: the common `PerformanceEntry` value carries all portable fields including `detail`; JSON/object-tree serialization is not in the language or libraries.
- `PerformanceObserver` entry types beyond `"mark"` and `"measure"` (resource, function, http and so on), single-type `observe({type})`, `supportedEntryTypes` and `PerformanceObserver.supportedEntryTypes`: these belong to other modules or platform features; unknown types fail with `ERR_INVALID_ARG_VALUE`.
- `histogram` (the Node HDR histogram object with bucket iteration): `EventLoopDelay` exposes the fixed live statistics and enable/disable/reset methods as typed functions, not the platform object.
- `PerformanceNodeTiming`, `timerify`, `performance.measureMemory`, GC observer and `perf_hooks.constants`: Node-specific timing, callback wrapping and diagnostic hooks are outside the portable form.
- `mark`/`measure` with non-text `detail` objects: only text detail is carried.
- `performance` as a module-level value object and `EventLoopDelay` fields as frozen constructor copies: values are functions/methods because both are live runtime handles; a constructor snapshot would be stale.

### Tests

`perf-hooks-now-monotonic`, `perf-hooks-time-origin-epoch`, `perf-hooks-mark-entry`, `perf-hooks-measure-between-marks`, `perf-hooks-measure-direct-values`, `perf-hooks-measure-both-forms-error`, `perf-hooks-measure-unknown-mark`, `perf-hooks-measure-negative-duration`, `perf-hooks-measure-null-options`, `perf-hooks-get-entries-order`, `perf-hooks-get-entries-by-name-type`, `perf-hooks-clear-marks`, `perf-hooks-clear-measures`, `perf-hooks-entries-copy`, `perf-hooks-mark-detail-text`, `perf-hooks-observer-marks`, `perf-hooks-observer-take-records`, `perf-hooks-observer-disconnect`, `perf-hooks-observer-invalid-types`, `perf-hooks-event-loop-utilization`, `perf-hooks-event-loop-utilization-interval`, `perf-hooks-event-loop-delay-stats-live`, `perf-hooks-event-loop-delay-enable-disable`, `perf-hooks-event-loop-delay-reset`, `perf-hooks-event-loop-delay-percentile-range`, `perf-hooks-no-import-side-effect`.


### Construction boundary

The handle inputs of factory-created classes belong to the private module
`src/internal/perf_hooks-handles.ts`. Only this package can name them. The constructor
transfers ownership without exposing a platform object.
