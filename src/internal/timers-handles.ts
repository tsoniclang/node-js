export declare class TimeoutHandle implements ImplicitlyCopyable {
}

export declare class ImmediateHandle implements ImplicitlyCopyable {
}

export declare class CancelHandle implements ImplicitlyCopyable {
}

export declare class IntervalHandle implements ImplicitlyCopyable {
}

export function checkTimeoutRange(milliseconds: uint32): void {
    if (milliseconds > 2147483647) {
        throw new Error("ERR_OUT_OF_RANGE: The time must be at most 2147483647 milliseconds");
    }
}
