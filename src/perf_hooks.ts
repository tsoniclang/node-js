import {
    performance as nodePerformance,
    monitorEventLoopDelay as nodeMonitorEventLoopDelay,
    PerformanceObserver as NodePerformanceObserver
} from "perf_hooks";
import type {
    Performance as NodePerformance,
    PerformanceEntry as NodePerformanceEntry,
    IntervalHistogram as NodeHistogram,
    PerformanceMark as NodePerformanceMark,
    PerformanceMeasure as NodePerformanceMeasure,
    PerformanceObserverEntryList as NodePerformanceObserverEntryList
} from "perf_hooks";
import {
    PerformanceHandle,
    HistogramHandle,
    fromNodeEntries,
    fromNodeMark,
    fromNodeMeasure
} from "./perf_hooks/entries";

type UtilizationFields = { utilization: float64, active: float64, idle: float64 };

declare function timelineEntries(handle: NodePerformance, name: string | null, type: string): NodePerformanceEntry[];

declare function observeNode(
    observer: NodePerformanceObserver,
    entryTypes: string[],
    buffered: boolean | null
): void;

declare function performanceMarkWithDetailNative(
    handle: NodePerformance,
    name: string,
    detail: string
): NodePerformanceMark;

declare function performanceMeasureNative(
    handle: NodePerformance,
    name: string,
    startMark: string | null,
    startTime: float64 | null,
    endMark: string | null,
    endTime: float64 | null,
    duration: float64 | null,
    detail: string | null
): NodePerformanceMeasure;

declare function eventLoopUtilizationSinceNative(
    handle: NodePerformance,
    utilization: float64,
    active: float64,
    idle: float64
): UtilizationFields;

declare function monitorEventLoopDelayHandle(resolution: float64): NodeHistogram;

export class PerformanceEntry implements Copyable {
    readonly name: string;
    readonly entryType: string;
    readonly startTime: float64;
    readonly duration: float64;
    readonly detail: string | null;

    constructor(
        name: string,
        entryType: string,
        startTime: float64,
        duration: float64,
        detail: string | null
    ) {
        this.name = name;
        this.entryType = entryType;
        this.startTime = startTime;
        this.duration = duration;
        this.detail = detail;
    }
}

export class MarkOptions {
    detail: string | null;

    constructor() {
        this.detail = null;
    }
}

export class MeasureOptions {
    startMark: string | null;
    endMark: string | null;
    start: float64 | null;
    end: float64 | null;
    duration: float64 | null;
    detail: string | null;

    constructor() {
        this.startMark = null;
        this.endMark = null;
        this.start = null;
        this.end = null;
        this.duration = null;
        this.detail = null;
    }
}

export class PerformanceObserverOptions {
    entryTypes: string[];
    buffered: boolean | null;

    constructor(entryTypes: string[]) {
        this.entryTypes = [...entryTypes];
        this.buffered = null;
    }
}

export class PerformanceObserverEntryList {
    private readonly entries: PerformanceEntry[];

    constructor(entries: owned<PerformanceEntry[]>) {
        this.entries = move(entries);
    }

    getEntries(): PerformanceEntry[] {
        let result: PerformanceEntry[] = [];
        result.reserve(this.entries.count);
        for (const entry of this.entries) {
            result.add(copy(entry));
        }
        return move(result);
    }

    getEntriesByType(entryType: string): PerformanceEntry[] {
        let result: PerformanceEntry[] = [];
        for (const entry of this.entries) {
            if (entry.entryType === entryType) {
                result.add(copy(entry));
            }
        }
        return move(result);
    }

    getEntriesByName(name: string, entryType: string | null): PerformanceEntry[] {
        let result: PerformanceEntry[] = [];
        for (const entry of this.entries) {
            if (entry.name === name && (entryType === null || entry.entryType === entryType)) {
                result.add(copy(entry));
            }
        }
        return move(result);
    }
}

export class PerformanceObserver {
    private readonly observer: NodePerformanceObserver;

    constructor(callback: owned<(list: PerformanceObserverEntryList) => void>) {
        const stored = move(callback);
        const sink = move((
            entries: NodePerformanceObserverEntryList,
            observer: NodePerformanceObserver
        ): void => {
            const list = new PerformanceObserverEntryList(
                fromNodeEntries(entries.getEntries())
            );
            stored(list);
        });
        this.observer = new NodePerformanceObserver(move(sink));
    }

    observe(options: PerformanceObserverOptions): void {
        for (const entryType of options.entryTypes) {
            if (entryType !== "mark" && entryType !== "measure") {
                throw new Error("ERR_INVALID_ARG_VALUE: The entry types must be mark or measure");
            }
        }
        if (options.entryTypes.count === 0) {
            throw new Error("ERR_INVALID_ARG_VALUE: The entry types must not be empty");
        }
        observeNode(this.observer, options.entryTypes, options.buffered);
    }

    disconnect(): void {
        this.observer.disconnect();
    }

    takeRecords(): PerformanceEntry[] {
        return fromNodeEntries(this.observer.takeRecords());
    }
}

export class EventLoopUtilization {
    readonly utilization: float64;
    readonly active: float64;
    readonly idle: float64;

    constructor(utilization: float64, active: float64, idle: float64) {
        this.utilization = utilization;
        this.active = active;
        this.idle = idle;
    }
}

export class Performance {
    private readonly handle: NodePerformance;

    constructor(handle: owned<PerformanceHandle>) {
        this.handle = handle.value;
    }

    now(): float64 {
        return this.handle.now();
    }

    timeOrigin(): float64 {
        return this.handle.timeOrigin();
    }

    mark(name: string): PerformanceEntry {
        const entry = this.handle.mark(name);
        return fromNodeMark(entry, null);
    }

    mark(name: string, options: MarkOptions): PerformanceEntry {
        const detail = options.detail;
        if (detail === null) {
            const entry = this.handle.mark(name);
            return fromNodeMark(entry, null);
        }
        const entry = performanceMarkWithDetailNative(this.handle, name, detail);
        return fromNodeMark(entry, detail);
    }

    measure(name: string): PerformanceEntry {
        return fromNodeMeasure(this.handle.measure(name), null);
    }

    measure(name: string, options: MeasureOptions): PerformanceEntry {
        validateMeasureOptions(options);
        const entry = performanceMeasureNative(
            this.handle,
            name,
            options.startMark,
            options.start,
            options.endMark,
            options.end,
            options.duration,
            options.detail
        );
        return fromNodeMeasure(entry, options.detail);
    }

    clearMarks(name: string | null): void {
        if (name === null) this.handle.clearMarks();
        else this.handle.clearMarks(name);
    }

    clearMeasures(name: string | null): void {
        if (name === null) this.handle.clearMeasures();
        else this.handle.clearMeasures(name);
    }

    getEntries(): PerformanceEntry[] {
        return fromNodeEntries(this.handle.getEntries());
    }

    getEntriesByName(name: string, type: string | null): PerformanceEntry[] {
        if (type === null) return fromNodeEntries(this.handle.getEntriesByName(name));
        return fromNodeEntries(timelineEntries(this.handle, name, type));
    }

    getEntriesByType(type: string): PerformanceEntry[] {
        return fromNodeEntries(timelineEntries(this.handle, null, type));
    }

    eventLoopUtilization(): EventLoopUtilization {
        const result = this.handle.eventLoopUtilization();
        return new EventLoopUtilization(result.utilization(), result.active(), result.idle());
    }

    eventLoopUtilization(previous: EventLoopUtilization): EventLoopUtilization {
        return toUtilization(
            eventLoopUtilizationSinceNative(
                this.handle,
                previous.utilization,
                previous.active,
                previous.idle
            )
        );
    }
}

export class IntervalHistogram {
    private readonly handle: NodeHistogram;

    constructor(handle: owned<HistogramHandle>) {
        this.handle = handle.value;
    }

    enable(): boolean { return this.handle.enable(); }
    disable(): boolean { return this.handle.disable(); }
    reset(): void { this.handle.reset(); }
    min(): float64 { return this.handle.min(); }
    max(): float64 { return this.handle.max(); }
    mean(): float64 { return this.handle.mean(); }
    stddev(): float64 { return this.handle.stddev(); }

    percentile(percentile: float64): float64 {
        if (!(percentile > 0.0 && percentile <= 100.0)) {
            throw new Error("ERR_OUT_OF_RANGE: The percentile must be greater than zero and at most 100");
        }
        return this.handle.percentile(percentile);
    }
}

function toUtilization(fields: UtilizationFields): EventLoopUtilization {
    return new EventLoopUtilization(
        fields.utilization,
        fields.active,
        fields.idle
    );
}

function validateMeasureOptions(options: MeasureOptions): void {
    if (options.startMark !== null && options.start !== null) {
        throw new Error(
            "ERR_INVALID_ARG_VALUE: MeasureOptions cannot set both startMark and start"
        );
    }
    if (options.endMark !== null && options.end !== null) {
        throw new Error(
            "ERR_INVALID_ARG_VALUE: MeasureOptions cannot set both endMark and end"
        );
    }
    const duration = options.duration;
    if (duration !== null && (!(duration >= 0.0) || duration > 1.7976931348623157e308)) {
        throw new Error(
            "ERR_OUT_OF_RANGE: The duration must be a finite non-negative number"
        );
    }
}

export function eventLoopUtilization(): EventLoopUtilization {
    return performance().eventLoopUtilization();
}

export function eventLoopUtilization(previous: EventLoopUtilization): EventLoopUtilization {
    return performance().eventLoopUtilization(previous);
}

export function monitorEventLoopDelay(): IntervalHistogram {
    const handle: HistogramHandle = { value: nodeMonitorEventLoopDelay() };
    return new IntervalHistogram(move(handle));
}

export function monitorEventLoopDelay(resolution: uint32): IntervalHistogram {
    const handle: HistogramHandle = { value: monitorEventLoopDelayHandle(float64(resolution)) };
    return new IntervalHistogram(move(handle));
}

export function performance(): Performance {
    const handle: PerformanceHandle = { value: nodePerformance() };
    return new Performance(move(handle));
}
