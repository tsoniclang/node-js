import { EventSubscription } from "../events";
import {
    onInputError,
    onOutputDrain,
    onOutputError,
    signalSupported
} from "./native";

export function validateSignal(signal: string): void {
    if (!isKnownSignal(signal)) {
        throw new Error("ERR_INVALID_ARG_VALUE: The signal is not supported: " + signal);
    }
    if (!signalSupported(signal)) {
        throw new Error("ERR_UNKNOWN_SIGNAL: Unknown signal: " + signal);
    }
}

function isKnownSignal(signal: string): boolean {
    return signal === "SIGINT"
        || signal === "SIGTERM"
        || signal === "SIGKILL"
        || signal === "SIGHUP"
        || signal === "SIGQUIT"
        || signal === "SIGUSR1"
        || signal === "SIGUSR2"
        || signal === "SIGBREAK"
        || signal === "SIGWINCH"
        || signal === "SIGSTOP"
        || signal === "SIGCONT";
}

export function subscribeOutputError(
    isError: boolean,
    listener: owned<(error: Error) => void>
): origins<EventSubscription, listener> {
    const remove = onOutputError(isError, move(listener));
    return new EventSubscription(move(remove));
}

export function subscribeOutputDrain(
    isError: boolean,
    listener: owned<() => void>
): origins<EventSubscription, listener> {
    const remove = onOutputDrain(isError, move(listener));
    return new EventSubscription(move(remove));
}

export function subscribeInputError(
    listener: owned<(error: Error) => void>
): origins<EventSubscription, listener> {
    const remove = onInputError(move(listener));
    return new EventSubscription(move(remove));
}
