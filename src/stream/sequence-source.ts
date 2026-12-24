import { Wake } from "../internal/wake";
import { ReadableSource } from "./contracts";
import {
    busyReadMessage,
    chooseError,
    destroyedMessage,
    isPrematureClose,
    prematureCloseMessage
} from "./state";

class PullState {
    busy: boolean;
    closed: boolean;
    done: boolean;
    errorText: string | null;
    hasItem: boolean;
    item: uint8[] | null;
    needItem: boolean;
    pumpTask: Task<void> | null;

    constructor() {
        this.busy = false;
        this.closed = false;
        this.done = false;
        this.errorText = null;
        this.hasItem = false;
        this.item = null;
        this.needItem = false;
        this.pumpTask = null;
    }
}

async function waitForDemand(
    state: Shared<Mutex<PullState>>,
    pumpWake: Wake
): Task<boolean> {
    const live = copy(state);
    const wake = copy(pumpWake);
    while (true) {
        {
            using guard = live.value.lock();
            if (guard.value.closed) {
                return false;
            }
            if (guard.value.needItem && !guard.value.hasItem) {
                guard.value.needItem = false;
                return true;
            }
        }
        await wake.wait();
    }
}

async function deliverItem(
    state: Shared<Mutex<PullState>>,
    readerWake: Wake,
    pumpWake: Wake,
    item: owned<uint8[]>
): Task<boolean> {
    const live = copy(state);
    const rw = copy(readerWake);
    const pw = copy(pumpWake);
    let accepted = false;
    {
        using guard = live.value.lock();
        if (!guard.value.closed && guard.value.errorText === null && !guard.value.done) {
            guard.value.item = move(item);
            guard.value.hasItem = true;
            guard.value.needItem = false;
            accepted = true;
        }
    }
    if (!accepted) {
        return false;
    }
    rw.wake();
    while (true) {
        let wait = false;
        {
            using guard = live.value.lock();
            if (guard.value.closed || guard.value.errorText !== null) {
                return false;
            }
            if (!guard.value.hasItem) {
                return true;
            }
            wait = true;
        }
        if (wait) {
            await pw.wait();
        }
    }
}

function markDone(state: Shared<Mutex<PullState>>, readerWake: Wake): void {
    const live = copy(state);
    const rw = copy(readerWake);
    {
        using guard = live.value.lock();
        if (guard.value.closed || guard.value.errorText !== null) {
            return;
        }
        guard.value.done = true;
        guard.value.needItem = false;
    }
    rw.wake();
}

function markFailed(
    state: Shared<Mutex<PullState>>,
    readerWake: Wake,
    message: string
): void {
    const live = copy(state);
    const rw = copy(readerWake);
    {
        using guard = live.value.lock();
        guard.value.errorText = chooseError(guard.value.errorText, message);
        guard.value.needItem = false;
    }
    rw.wake();
}

class PullCore {
    private readonly state: Shared<Mutex<PullState>>;
    private readonly readerWake: Wake;
    private readonly pumpWake: Wake;

    constructor() {
        this.state = new Shared<Mutex<PullState>>(new Mutex<PullState>(new PullState()));
        this.readerWake = new Wake();
        this.pumpWake = new Wake();
    }

    start(source: owned<AsyncSequence<uint8[]>>): void {
        const state = copy(this.state);
        const task = this.pump(move(source));
        {
            using guard = state.value.lock();
            guard.value.pumpTask = move(task);
        }
    }

    async pump(
        source: owned<AsyncSequence<uint8[]>>
    ): Task<void> {
        const state = copy(this.state);
        const readerWake = copy(this.readerWake);
        const pumpWake = copy(this.pumpWake);
        try {
            if (!(await waitForDemand(state, pumpWake))) {
                return;
            }
            for await (const item of move(source)) {
                const keep = await deliverItem(state, readerWake, pumpWake, move(item));
                if (!keep) {
                    return;
                }
                if (!(await waitForDemand(state, pumpWake))) {
                    return;
                }
            }
            markDone(state, readerWake);
        } catch (error) {
            const message = copy(error.message);
            markFailed(state, readerWake, message);
        }
    }

    async read(): Task<uint8[] | null> {
        const state = copy(this.state);
        const readerWake = copy(this.readerWake);
        const pumpWake = copy(this.pumpWake);
        let startPump = false;
        {
            using guard = state.value.lock();
            if (guard.value.busy) {
                throw new Error(busyReadMessage());
            }
            if (guard.value.errorText !== null) {
                let text = copy(guard.value.errorText);
                if (guard.value.closed && isPrematureClose(text)) {
                    text = destroyedMessage();
                }
                throw new Error(move(text));
            }
            if (guard.value.done && !guard.value.hasItem) {
                return null;
            }
            if (guard.value.closed) {
                throw new Error(destroyedMessage());
            }
            guard.value.busy = true;
            if (!guard.value.hasItem && !guard.value.needItem) {
                guard.value.needItem = true;
                startPump = true;
            }
        }
        if (startPump) {
            pumpWake.wake();
        }
        let chunk: uint8[] | null = null;
        let eof = false;
        let failureText: string | null = null;
        try {
            while (true) {
                let wait = false;
                let wakePump = false;
                let gotChunk = false;
                let errorText: string | null = null;
                let finished = false;
                {
                    using guard = state.value.lock();
                    if (guard.value.hasItem) {
                        chunk = replace(guard.value.item, null);
                        guard.value.hasItem = false;
                        guard.value.needItem = false;
                        gotChunk = true;
                        wakePump = true;
                    } else if (guard.value.errorText !== null) {
                        errorText = copy(guard.value.errorText);
                    } else if (guard.value.closed) {
                        errorText = prematureCloseMessage();
                    } else if (guard.value.done) {
                        finished = true;
                    } else {
                        if (!guard.value.needItem) {
                            guard.value.needItem = true;
                            wakePump = true;
                        }
                        wait = true;
                    }
                }
                if (wakePump) {
                    pumpWake.wake();
                }
                if (gotChunk) {
                    return move(chunk);
                }
                if (errorText !== null) {
                    failureText = errorText;
                    break;
                }
                if (finished) {
                    eof = true;
                    break;
                }
                if (wait) {
                    await readerWake.wait();
                }
            }
        } finally {
            {
                using guard = state.value.lock();
                guard.value.busy = false;
            }
        }
        if (failureText !== null) {
            throw new Error(move(failureText));
        }
        if (eof) {
            return null;
        }
        return move(chunk);
    }

    close(): void {
        const state = copy(this.state);
        const readerWake = copy(this.readerWake);
        const pumpWake = copy(this.pumpWake);
        let doomedTask: Task<void> | null = null;
        let doomedItem: uint8[] | null = null;
        let already = false;
        {
            using guard = state.value.lock();
            if (guard.value.closed) {
                already = true;
            } else {
                guard.value.closed = true;
                if (guard.value.errorText === null && !guard.value.done) {
                    guard.value.errorText = prematureCloseMessage();
                }
                doomedTask = replace(guard.value.pumpTask, null);
                if (guard.value.hasItem) {
                    doomedItem = replace(guard.value.item, null);
                    guard.value.hasItem = false;
                }
                guard.value.needItem = false;
            }
        }
        if (already) {
            return;
        }
        readerWake.wake();
        pumpWake.wake();
        doomedTask = null;
        doomedItem = null;
    }
}

export class SequenceSource implements ReadableSource {
    private readonly core: PullCore;

    constructor(source: owned<AsyncSequence<uint8[]>>) {
        const core = new PullCore();
        core.start(move(source));
        this.core = move(core);
    }

    read(): Task<uint8[] | null> {
        return this.core.read();
    }

    close(): void {
        this.core.close();
    }
}
