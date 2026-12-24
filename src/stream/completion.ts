import { Wake } from "../internal/wake";
import { chooseError, wakeAll, WaiterSet, WaitTicket } from "./state";

class CompletionState {
    readDone: boolean;
    writeDone: boolean;
    errorText: string | null;
    waiters: WaiterSet;

    constructor(readRequired: boolean, writeRequired: boolean) {
        this.readDone = !readRequired;
        this.writeDone = !writeRequired;
        this.errorText = null;
        this.waiters = new WaiterSet();
    }
}

export class Completion implements Copyable {
    private readonly state: Shared<Mutex<CompletionState>>;

    constructor(readRequired: boolean, writeRequired: boolean) {
        this.state = new Shared<Mutex<CompletionState>>(
            new Mutex<CompletionState>(new CompletionState(readRequired, writeRequired))
        );
    }

    completeRead(): void {
        const state = copy(this.state);
        let wakes: Wake[] = [];
        {
            using guard = state.value.lock();
            if (guard.value.errorText !== null || guard.value.readDone) {
                return;
            }
            guard.value.readDone = true;
            if (guard.value.writeDone) {
                wakes = guard.value.waiters.drain();
            }
        }
        wakeAll(move(wakes));
    }

    completeWrite(): void {
        const state = copy(this.state);
        let wakes: Wake[] = [];
        {
            using guard = state.value.lock();
            if (guard.value.errorText !== null || guard.value.writeDone) {
                return;
            }
            guard.value.writeDone = true;
            if (guard.value.readDone) {
                wakes = guard.value.waiters.drain();
            }
        }
        wakeAll(move(wakes));
    }

    fail(message: string): void {
        const state = copy(this.state);
        let wakes: Wake[] = [];
        {
            using guard = state.value.lock();
            guard.value.errorText = chooseError(guard.value.errorText, message);
            guard.value.readDone = true;
            guard.value.writeDone = true;
            wakes = guard.value.waiters.drain();
        }
        wakeAll(move(wakes));
    }

    async finished(): Task<void> {
        const state = copy(this.state);
        while (true) {
            let errorText: string | null = null;
            let ready = false;
            let ticket: WaitTicket | null = null;
            {
                using guard = state.value.lock();
                if (guard.value.errorText !== null) {
                    errorText = copy(guard.value.errorText);
                } else if (guard.value.readDone && guard.value.writeDone) {
                    ready = true;
                } else {
                    ticket = guard.value.waiters.add();
                }
            }
            if (errorText !== null) {
                throw new Error(move(errorText));
            }
            if (ready) {
                return;
            }
            if (ticket !== null) {
                const pending = copy(ticket);
                const wake = copy(pending.wake);
                const id = pending.id;
                try {
                    await wake.wait();
                } finally {
                    {
                        using guard = state.value.lock();
                        guard.value.waiters.remove(id);
                    }
                }
            }
        }
    }
}
