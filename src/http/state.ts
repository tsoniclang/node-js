import type { IncomingMessage } from "../http";
import type { IncomingMessageHandle } from "../internal/http-handles";
import { Wake } from "../internal/wake";

export class ResponseHandlerEntry {
    readonly id: uint64;
    readonly handler: (response: owned<IncomingMessage>) => Task<void>;

    constructor(id: uint64, handler: owned<(response: owned<IncomingMessage>) => Task<void>>) {
        this.id = id;
        this.handler = move(handler);
    }
}

export class ResponseWait {
    readonly id: uint64;
    readonly wake: Wake;

    constructor(id: uint64, wake: Wake) {
        this.id = id;
        this.wake = copy(wake);
    }
}

export class RequestState {
    response: IncomingMessageHandle | null;
    failure: string | null;
    closed: boolean;
    waiters: ResponseWait[];
    handlers: Shared<ResponseHandlerEntry>[];
    nextId: uint64;

    constructor() {
        let waiters: ResponseWait[] = [];
        let handlers: Shared<ResponseHandlerEntry>[] = [];
        this.response = null;
        this.failure = null;
        this.closed = false;
        this.waiters = move(waiters);
        this.handlers = move(handlers);
        this.nextId = 0;
    }
}

export function removeResponseHandler(state: Shared<Mutex<RequestState>>, id: uint64): void {
    let removed: Shared<ResponseHandlerEntry> | null = null;
    {
        using guard = state.value.lock();
        for (let i: uint32 = 0; i < guard.value.handlers.count; i += 1) {
            if (guard.value.handlers[i].value.id === id) {
                removed = guard.value.handlers.remove(i);
                break;
            }
        }
    }
}

export function cancelResponseWait(state: Shared<Mutex<RequestState>>, id: uint64): void {
    using guard = state.value.lock();
    for (let i: uint32 = 0; i < guard.value.waiters.count; i += 1) {
        if (guard.value.waiters[i].id === id) {
            guard.value.waiters.remove(i);
            break;
        }
    }
}
