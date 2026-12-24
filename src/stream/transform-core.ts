import { Wake } from "../internal/wake";
import { TransformEndpoint } from "./endpoint";
import {
    appendWakes,
    busyReadMessage,
    destroyedMessage,
    isPrematureClose,
    prematureCloseMessage,
    wakeAll,
    WaitTicket,
    writeAfterEndMessage
} from "./state";
import {
    currentErrorText,
    failTransform,
    TransformDefinition,
    TransformState,
    waitForSpace,
    waitForTurn,
    waitWriteDone
} from "./transform-support";

export class TransformEngine implements TransformEndpoint {
    private readonly state: Shared<Mutex<TransformState>>;
    private readonly definition: Shared<TransformDefinition>;

    constructor(definition: owned<TransformDefinition>, highWaterMark: uint32) {
        this.state = new Shared<Mutex<TransformState>>(
            new Mutex<TransformState>(new TransformState(highWaterMark))
        );
        this.definition = new Shared<TransformDefinition>(move(definition));
    }

    async write(data: owned<uint8[]>): Task<void> {
        const state = copy(this.state);
        const definition = copy(this.definition);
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
            if (guard.value.writeEndedRequested) {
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
            await waitForSpace(state);
            const transformed = await definition.value.apply(move(data));
            let pushed = false;
            let postError: string | null = null;
            let wakes: Wake[] = [];
            {
                using guard = state.value.lock();
                if (guard.value.errorText !== null) {
                    postError = copy(guard.value.errorText);
                } else if (guard.value.closed) {
                    postError = prematureCloseMessage();
                } else {
                    guard.value.output.push(move(transformed));
                    pushed = true;
                    wakes = guard.value.outputWaiters.drain();
                }
            }
            wakeAll(move(wakes));
            if (postError !== null) {
                throw new Error(move(postError));
            }
            if (!pushed) {
                throw new Error(prematureCloseMessage());
            }
            settled = true;
        } catch (error) {
            const message = copy(error.message);
            const failedWakes = failTransform(state, message);
            wakeAll(move(failedWakes));
            const chosen = currentErrorText(state);
            if (chosen !== null) {
                failureText = chosen;
            } else {
                failureText = message;
            }
        } finally {
            let wakes: Wake[] = [];
            let canceled = false;
            {
                using guard = state.value.lock();
                const leaveWakes = guard.value.gate.leave(pending.id);
                appendWakes(wakes, move(leaveWakes));
                if (active && !settled && failureText === null && guard.value.errorText === null && !guard.value.closed) {
                    canceled = true;
                }
                if (guard.value.errorText !== null || guard.value.closed) {
                    const rest = guard.value.gate.failAll();
                    appendWakes(wakes, move(rest));
                }
            }
            if (canceled) {
                const failedWakes = failTransform(state, prematureCloseMessage());
                appendWakes(wakes, move(failedWakes));
            }
            wakeAll(move(wakes));
        }
        if (failureText !== null) {
            throw new Error(move(failureText));
        }
    }

    async end(): Task<void> {
        const state = copy(this.state);
        const definition = copy(this.definition);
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
            if (guard.value.writeEndedRequested) {
                already = true;
            } else {
                guard.value.writeEndedRequested = true;
                ticket = guard.value.gate.add();
            }
        }
        if (already) {
            await waitWriteDone(state);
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
            const flushed = await definition.value.applyFlush();
            let postError: string | null = null;
            let wakes: Wake[] = [];
            {
                using guard = state.value.lock();
                if (guard.value.errorText !== null) {
                    postError = copy(guard.value.errorText);
                } else if (guard.value.closed) {
                    postError = prematureCloseMessage();
                } else {
                    if (flushed !== null) {
                        guard.value.output.push(move(flushed));
                    }
                    guard.value.writeDone = true;
                    const writeWakes = guard.value.writeWaiters.drain();
                    appendWakes(wakes, move(writeWakes));
                    const outputWakes = guard.value.outputWaiters.drain();
                    appendWakes(wakes, move(outputWakes));
                    if (guard.value.readDone) {
                        const finishWakes = guard.value.finishWaiters.drain();
                        appendWakes(wakes, move(finishWakes));
                    }
                }
            }
            wakeAll(move(wakes));
            if (postError !== null) {
                throw new Error(move(postError));
            }
            settled = true;
        } catch (error) {
            const message = copy(error.message);
            const failedWakes = failTransform(state, message);
            wakeAll(move(failedWakes));
            const chosen = currentErrorText(state);
            if (chosen !== null) {
                failureText = chosen;
            } else {
                failureText = message;
            }
        } finally {
            let wakes: Wake[] = [];
            let canceled = false;
            {
                using guard = state.value.lock();
                const leaveWakes = guard.value.gate.leave(pending.id);
                appendWakes(wakes, move(leaveWakes));
                if (active && !settled && failureText === null && guard.value.errorText === null && !guard.value.closed) {
                    canceled = true;
                }
                if (guard.value.errorText !== null || guard.value.closed) {
                    const rest = guard.value.gate.failAll();
                    appendWakes(wakes, move(rest));
                }
            }
            if (canceled) {
                const failedWakes = failTransform(state, prematureCloseMessage());
                appendWakes(wakes, move(failedWakes));
            }
            wakeAll(move(wakes));
        }
        if (failureText !== null) {
            throw new Error(move(failureText));
        }
    }

    async read(): Task<uint8[] | null> {
        const state = copy(this.state);
        {
            using guard = state.value.lock();
            if (guard.value.readBusy) {
                throw new Error(busyReadMessage());
            }
            if (guard.value.errorText !== null) {
                let text = copy(guard.value.errorText);
                if (guard.value.closed && isPrematureClose(text)) {
                    text = destroyedMessage();
                }
                throw new Error(move(text));
            }
            if (guard.value.readDone) {
                return null;
            }
            if (guard.value.closed) {
                throw new Error(destroyedMessage());
            }
            guard.value.readBusy = true;
        }
        let chunk: uint8[] | null = null;
        let eof = false;
        let failureText: string | null = null;
        try {
            while (true) {
                let waitTicket: WaitTicket | null = null;
                let hasChunk = false;
                let done = false;
                let errorText: string | null = null;
                let spaceWakes: Wake[] = [];
                let finishWakes: Wake[] = [];
                {
                    using guard = state.value.lock();
                    if (guard.value.errorText !== null) {
                        errorText = copy(guard.value.errorText);
                    } else if (guard.value.closed) {
                        errorText = prematureCloseMessage();
                    } else if (!guard.value.output.isEmpty()) {
                        const taken = guard.value.output.take();
                        if (taken !== null) {
                            chunk = move(taken);
                            hasChunk = true;
                        }
                        spaceWakes = guard.value.spaceWaiters.drain();
                    } else if (guard.value.writeDone) {
                        eof = true;
                        done = true;
                        guard.value.readDone = true;
                        finishWakes = guard.value.finishWaiters.drain();
                    } else {
                        waitTicket = guard.value.outputWaiters.add();
                    }
                }
                if (spaceWakes.count > 0) {
                    wakeAll(move(spaceWakes));
                }
                if (finishWakes.count > 0) {
                    wakeAll(move(finishWakes));
                }
                if (errorText !== null) {
                    failureText = errorText;
                    break;
                }
                if (hasChunk) {
                    break;
                }
                if (done) {
                    break;
                }
                if (waitTicket !== null) {
                    const pending = copy(waitTicket);
                    const wake = copy(pending.wake);
                    const id = pending.id;
                    try {
                        await wake.wait();
                    } finally {
                        {
                            using guard = state.value.lock();
                            guard.value.outputWaiters.remove(id);
                        }
                    }
                }
            }
        } finally {
            {
                using guard = state.value.lock();
                guard.value.readBusy = false;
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

    @drop
    release(this: mut<TransformEngine>): void {
        try { this.close(); } catch {}
    }

    close(): void {
        const state = copy(this.state);
        let wakes: Wake[] = [];
        let already = false;
        {
            using guard = state.value.lock();
            if (guard.value.closed) {
                already = true;
            } else {
                guard.value.closed = true;
                if (guard.value.errorText === null && !(guard.value.writeDone && guard.value.readDone)) {
                    guard.value.errorText = prematureCloseMessage();
                }
                guard.value.output.clear();
                const a = guard.value.outputWaiters.drain();
                appendWakes(wakes, move(a));
                const b = guard.value.spaceWaiters.drain();
                appendWakes(wakes, move(b));
                const c = guard.value.writeWaiters.drain();
                appendWakes(wakes, move(c));
                const d = guard.value.finishWaiters.drain();
                appendWakes(wakes, move(d));
                const e = guard.value.gate.failAll();
                appendWakes(wakes, move(e));
            }
        }
        if (already) {
            return;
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
                    ticket = guard.value.finishWaiters.add();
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
                        guard.value.finishWaiters.remove(id);
                    }
                }
            }
        }
    }

    isClosed(): boolean {
        const state = copy(this.state);
        using guard = state.value.lock();
        return guard.value.closed;
    }
}
