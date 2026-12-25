import { Wake } from "../internal/wake";
import { Completion } from "./completion";
import { StreamCompletion, WritableSink } from "./contracts";
import { WritableEndpoint } from "./endpoint";
import {
    appendWakes,
    chooseError,
    destroyedMessage,
    isPrematureClose,
    prematureCloseMessage,
    SerialGate,
    wakeAll,
    WaiterSet,
    WaitTicket,
    writeAfterEndMessage
} from "./state";

class WriteState {
    gate: SerialGate;
    closed: boolean;
    endRequested: boolean;
    writeEnded: boolean;
    errorText: string | null;
    writeWaiters: WaiterSet;

    constructor() {
        this.gate = new SerialGate();
        this.closed = false;
        this.endRequested = false;
        this.writeEnded = false;
        this.errorText = null;
        this.writeWaiters = new WaiterSet();
    }
}

async function waitForTurn(state: Shared<Mutex<WriteState>>, ticket: WaitTicket): Task<void> {
    const live = copy(state);
    const id = ticket.id;
    const ticketWake = copy(ticket.wake);
    while (true) {
        let shouldWait = false;
        let errorText: string | null = null;
        let first = false;
        {
            using guard = live.value.lock();
            if (guard.value.errorText !== null) {
                errorText = copy(guard.value.errorText);
            } else if (guard.value.closed) {
                errorText = prematureCloseMessage();
            } else if (guard.value.gate.isFirst(id)) {
                first = true;
            } else {
                shouldWait = true;
            }
        }
        if (errorText !== null) {
            throw new Error(move(errorText));
        }
        if (first) {
            return;
        }
        if (shouldWait) {
            await ticketWake.wait();
        }
    }
}

async function waitWriteEnded(state: Shared<Mutex<WriteState>>): Task<void> {
    const live = copy(state);
    while (true) {
        let errorText: string | null = null;
        let ready = false;
        let ticket: WaitTicket | null = null;
        {
            using guard = live.value.lock();
            if (guard.value.errorText !== null) {
                errorText = copy(guard.value.errorText);
            } else if (guard.value.writeEnded) {
                ready = true;
            } else if (guard.value.closed) {
                errorText = prematureCloseMessage();
            } else {
                ticket = guard.value.writeWaiters.add();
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
                    using guard = live.value.lock();
                    guard.value.writeWaiters.remove(id);
                }
            }
        }
    }
}

export class WritableCore implements WritableSink, StreamCompletion, Copyable {
    private readonly state: Shared<Mutex<WriteState>>;
    private readonly endpoint: Shared<WritableEndpoint>;
    private readonly completion: Completion;

    constructor(sink: owned<WritableSink>, completion: Completion) {
        this.state = new Shared<Mutex<WriteState>>(new Mutex<WriteState>(new WriteState()));
        this.endpoint = new Shared<WritableEndpoint>(new WritableEndpoint(move(sink)));
        this.completion = copy(completion);
    }

    async write(data: owned<uint8[]>): Task<void> {
        const state = copy(this.state);
        const endpoint = copy(this.endpoint);
        const completion = copy(this.completion);
        let ticket: WaitTicket | null = null;
        {
            using guard = state.value.lock();
            if (guard.value.errorText !== null) {
                let text = copy(guard.value.errorText);
                if (guard.value.closed && isPrematureClose(text)) {
                    text = destroyedMessage();
                }
                throw new Error(move(text));
            }
            if (guard.value.closed) {
                throw new Error(destroyedMessage());
            }
            if (guard.value.endRequested) {
                throw new Error(writeAfterEndMessage());
            }
            ticket = guard.value.gate.add();
        }
        if (ticket === null) {
            throw new Error("ERR_INVALID_STATE: The write could not be queued");
        }
        const pending = copy(ticket);
        let active = false;
        let settled = false;
        let failureText: string | null = null;
        try {
            await waitForTurn(state, pending);
            active = true;
            await endpoint.value.write(move(data));
            let postError: string | null = null;
            {
                using guard = state.value.lock();
                if (guard.value.errorText !== null) {
                    postError = copy(guard.value.errorText);
                } else if (guard.value.closed) {
                    postError = prematureCloseMessage();
                    guard.value.errorText = copy(postError);
                }
            }
            if (postError !== null) {
                throw new Error(move(postError));
            }
            settled = true;
        } catch (error) {
            const message = copy(error.message);
            let chosen = message;
            {
                using guard = state.value.lock();
                chosen = chooseError(guard.value.errorText, message);
                guard.value.errorText = copy(chosen);
            }
            completion.fail(chosen);
            failureText = chosen;
        } finally {
            let wakes: Wake[] = [];
            let cancelFailure: string | null = null;
            {
                using guard = state.value.lock();
                const leaveWakes = guard.value.gate.leave(pending.id);
                appendWakes(wakes, move(leaveWakes));
                if (guard.value.errorText !== null || guard.value.closed) {
                    const rest = guard.value.gate.failAll();
                    appendWakes(wakes, move(rest));
                }
                if (active && !settled && failureText === null && guard.value.errorText === null && !guard.value.closed) {
                    guard.value.errorText = prematureCloseMessage();
                    cancelFailure = copy(guard.value.errorText);
                    const rest = guard.value.gate.failAll();
                    appendWakes(wakes, move(rest));
                }
            }
            wakeAll(move(wakes));
            if (cancelFailure !== null) {
                completion.fail(cancelFailure);
            }
        }
        if (failureText !== null) {
            throw new Error(move(failureText));
        }
    }

    async end(): Task<void> {
        const state = copy(this.state);
        const endpoint = copy(this.endpoint);
        const completion = copy(this.completion);
        let ticket: WaitTicket | null = null;
        let already = false;
        {
            using guard = state.value.lock();
            if (guard.value.errorText !== null) {
                let text = copy(guard.value.errorText);
                if (guard.value.closed && isPrematureClose(text)) {
                    text = destroyedMessage();
                }
                throw new Error(move(text));
            }
            if (guard.value.closed) {
                throw new Error(destroyedMessage());
            }
            if (guard.value.endRequested) {
                already = true;
            } else {
                guard.value.endRequested = true;
                ticket = guard.value.gate.add();
            }
        }
        if (already) {
            await waitWriteEnded(state);
            return;
        }
        if (ticket === null) {
            throw new Error("ERR_INVALID_STATE: The end could not be queued");
        }
        const pending = copy(ticket);
        let active = false;
        let settled = false;
        let failureText: string | null = null;
        try {
            await waitForTurn(state, pending);
            active = true;
            await endpoint.value.end();
            let postError: string | null = null;
            {
                using guard = state.value.lock();
                if (guard.value.errorText !== null) {
                    postError = copy(guard.value.errorText);
                } else if (guard.value.closed) {
                    postError = prematureCloseMessage();
                    guard.value.errorText = copy(postError);
                }
            }
            if (postError !== null) {
                throw new Error(move(postError));
            }
            let wakes: Wake[] = [];
            {
                using guard = state.value.lock();
                guard.value.writeEnded = true;
                wakes = guard.value.writeWaiters.drain();
            }
            wakeAll(move(wakes));
            settled = true;
            completion.completeWrite();
        } catch (error) {
            const message = copy(error.message);
            let chosen = message;
            let wakes: Wake[] = [];
            {
                using guard = state.value.lock();
                chosen = chooseError(guard.value.errorText, message);
                guard.value.errorText = copy(chosen);
                const waiting = guard.value.writeWaiters.drain();
                appendWakes(wakes, move(waiting));
            }
            completion.fail(chosen);
            failureText = chosen;
            wakeAll(move(wakes));
        } finally {
            let wakes: Wake[] = [];
            let cancelFailure: string | null = null;
            {
                using guard = state.value.lock();
                const leaveWakes = guard.value.gate.leave(pending.id);
                appendWakes(wakes, move(leaveWakes));
                if (guard.value.errorText !== null || guard.value.closed) {
                    const rest = guard.value.gate.failAll();
                    appendWakes(wakes, move(rest));
                    const waiting = guard.value.writeWaiters.drain();
                    appendWakes(wakes, move(waiting));
                }
                if (active && !settled && failureText === null && guard.value.errorText === null && !guard.value.closed) {
                    guard.value.errorText = prematureCloseMessage();
                    cancelFailure = copy(guard.value.errorText);
                    const rest = guard.value.gate.failAll();
                    appendWakes(wakes, move(rest));
                    const waiting = guard.value.writeWaiters.drain();
                    appendWakes(wakes, move(waiting));
                }
            }
            wakeAll(move(wakes));
            if (cancelFailure !== null) {
                completion.fail(cancelFailure);
            }
        }
        if (failureText !== null) {
            throw new Error(move(failureText));
        }
    }

    close(): void {
        const state = copy(this.state);
        const endpoint = copy(this.endpoint);
        const completion = copy(this.completion);
        let errorText: string | null = null;
        let wakes: Wake[] = [];
        {
            using guard = state.value.lock();
            if (guard.value.closed) {
                return;
            }
            guard.value.closed = true;
            if (guard.value.errorText === null && !guard.value.writeEnded) {
                guard.value.errorText = prematureCloseMessage();
            }
            if (guard.value.errorText !== null) {
                errorText = copy(guard.value.errorText);
            }
            const gateWakes = guard.value.gate.failAll();
            appendWakes(wakes, move(gateWakes));
            const waiting = guard.value.writeWaiters.drain();
            appendWakes(wakes, move(waiting));
        }
        if (errorText !== null) {
            completion.fail(errorText);
        }
        wakeAll(move(wakes));
        try {
            endpoint.value.close();
        } catch (error) {
            const message = copy(error.message);
            let chosen = message;
            {
                using guard = state.value.lock();
                chosen = chooseError(guard.value.errorText, message);
                guard.value.errorText = copy(chosen);
            }
            completion.fail(chosen);
            throw new Error(move(chosen));
        }
    }

    finished(): Task<void> {
        const completion = copy(this.completion);
        return completion.finished();
    }

    writableEnded(): boolean {
        using guard = this.state.value.lock();
        return guard.value.endRequested;
    }

    isClosed(): boolean {
        const state = copy(this.state);
        using guard = state.value.lock();
        return guard.value.closed;
    }
}
