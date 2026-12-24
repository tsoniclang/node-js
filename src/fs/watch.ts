import { EventSubscription } from "../events";
import { FSWatcherHandle } from "../internal/fs-watch-handles";
import { WatchOptions } from "./options";
import { WatchEvent } from "./stats";

type WatchRecord = { eventType: string, filename: string | null };

declare function startWatchNative(path: string, persistent: boolean, recursive: boolean): FSWatcherHandle;
declare function watchChanges(
    handle: FSWatcherHandle,
    listener: owned<(eventType: string, filename: string | null) => void>
): origins<() => void, listener>;
declare function watchErrors(
    handle: FSWatcherHandle, listener: owned<(error: Error) => void>
): origins<() => void, listener>;
declare function closeWatchNative(handle: FSWatcherHandle): void;
declare function closedWatchNative(handle: FSWatcherHandle): boolean;
declare function watchIterableNative(
    path: string, persistent: boolean, recursive: boolean
): AsyncSequence<WatchRecord>;

function changeSink(
    listener: owned<(event: WatchEvent) => void>
): origins<(eventType: string, filename: string | null) => void, listener> {
    const stored = move(listener);
    return move((eventType: string, filename: string | null): void => {
        stored(new WatchEvent(eventType, filename));
    });
}

export class FSWatcher {
    private readonly handle: FSWatcherHandle;

    private readonly initial: EventSubscription;

    constructor(handle: owned<FSWatcherHandle>, listener: owned<(event: WatchEvent) => void>) {
        const remove = watchChanges(handle, changeSink(move(listener)));
        this.initial = new EventSubscription(move(remove));
        this.handle = move(handle);
    }

    onError(listener: owned<(error: Error) => void>): origins<EventSubscription, listener> {
        const remove = watchErrors(this.handle, move(listener));
        return new EventSubscription(move(remove));
    }

    onChange(listener: owned<(event: WatchEvent) => void>): origins<EventSubscription, listener> {
        const remove = watchChanges(this.handle, changeSink(move(listener)));
        return new EventSubscription(move(remove));
    }

    close(): void {
        this.initial.close();
        closeWatchNative(this.handle);
    }
    isClosed(): boolean { return closedWatchNative(this.handle); }
}

export function watch(path: string, listener: owned<(event: WatchEvent) => void>): origins<FSWatcher, listener> {
    return watch(path, new WatchOptions(), move(listener));
}

export function watch(
    path: string, options: WatchOptions, listener: owned<(event: WatchEvent) => void>
): origins<FSWatcher, listener> {
    const handle = startWatchNative(path, options.persistent ?? true, options.recursive ?? false);
    return new FSWatcher(move(handle), move(listener));
}

export function watchAsync(path: string): AsyncSequence<WatchEvent> {
    return watchEventSequence(copy(path), true, false);
}

export function watchAsync(path: string, options: WatchOptions): AsyncSequence<WatchEvent> {
    return watchEventSequence(copy(path), options.persistent ?? true, options.recursive ?? false);
}

async function* watchEventSequence(
    path: owned<string>, persistent: owned<boolean>, recursive: owned<boolean>
): AsyncSequence<WatchEvent> {
    for await (const record of watchIterableNative(path, persistent, recursive)) {
        yield new WatchEvent(record.eventType, record.filename);
    }
}
