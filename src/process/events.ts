import { EventSubscription } from "../events";
import {
    onInputError,
    onOutputDrain,
    onOutputError
} from "./native";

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
