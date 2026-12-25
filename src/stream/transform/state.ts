import { Wake } from "../../events/wake";
import {
    appendWakes,
    ByteQueue,
    chooseError,
    prematureCloseMessage,
    SerialGate,
    WaiterSet,
    WaitTicket
} from "../state";

type ChunkTransform = (chunk: owned<uint8[]>) => Task<uint8[]>;
type FlushCallback = (() => Task<uint8[]>) | null;

export class TransformDefinition {
    private readonly transform: origins<ChunkTransform, transform>;
    private readonly flush: origins<FlushCallback, flush>;

    constructor(
        transform: owned<ChunkTransform>,
        flush: owned<FlushCallback>
    ) {
        this.transform = move(transform);
        this.flush = move(flush);
    }

    apply(chunk: owned<uint8[]>): Task<uint8[]> {
        return this.transform(move(chunk));
    }

    async applyFlush(): Task<uint8[] | null> {
        if (this.flush === null) {
            return null;
        }
        const pending = this.flush();
        const chunk = await move(pending);
        return move(chunk);
    }
}

export class TransformState {
    gate: SerialGate;
    output: ByteQueue;
    outputWaiters: WaiterSet;
    spaceWaiters: WaiterSet;
    writeWaiters: WaiterSet;
    finishWaiters: WaiterSet;
    closed: boolean;
    readBusy: boolean;
    readDone: boolean;
    writeEndedRequested: boolean;
    writeDone: boolean;
    errorText: string | null;
    highWaterMark: uint32;

    constructor(highWaterMark: uint32) {
        this.gate = new SerialGate();
        this.output = new ByteQueue();
        this.outputWaiters = new WaiterSet();
        this.spaceWaiters = new WaiterSet();
        this.writeWaiters = new WaiterSet();
        this.finishWaiters = new WaiterSet();
        this.closed = false;
        this.readBusy = false;
        this.readDone = false;
        this.writeEndedRequested = false;
        this.writeDone = false;
        this.errorText = null;
        this.highWaterMark = highWaterMark;
    }
}

export async function waitForTurn(
    state: Shared<Mutex<TransformState>>,
    ticket: WaitTicket
): Task<void> {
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

export async function waitForSpace(
    state: Shared<Mutex<TransformState>>
): Task<void> {
    const live = copy(state);
    while (true) {
        let errorText: string | null = null;
        let ready = false;
        let ticket: WaitTicket | null = null;
        {
            using guard = live.value.lock();
            if (guard.value.errorText !== null) {
                errorText = copy(guard.value.errorText);
            } else if (guard.value.closed) {
                errorText = prematureCloseMessage();
            } else if (
                guard.value.highWaterMark === 0 ||
                guard.value.output.byteCount() < uint64(guard.value.highWaterMark)
            ) {
                ready = true;
            } else {
                ticket = guard.value.spaceWaiters.add();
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
                    guard.value.spaceWaiters.remove(id);
                }
            }
        }
    }
}

export async function waitWriteDone(
    state: Shared<Mutex<TransformState>>
): Task<void> {
    const live = copy(state);
    while (true) {
        let errorText: string | null = null;
        let ready = false;
        let ticket: WaitTicket | null = null;
        {
            using guard = live.value.lock();
            if (guard.value.errorText !== null) {
                errorText = copy(guard.value.errorText);
            } else if (guard.value.writeDone) {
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

export function failTransform(
    state: Shared<Mutex<TransformState>>,
    message: string
): Wake[] {
    const live = copy(state);
    let wakes: Wake[] = [];
    {
        using guard = live.value.lock();
        guard.value.errorText = chooseError(guard.value.errorText, message);
        guard.value.readDone = true;
        guard.value.writeDone = true;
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
    return move(wakes);
}

export function currentErrorText(
    state: Shared<Mutex<TransformState>>
): string | null {
    const live = copy(state);
    using guard = live.value.lock();
    if (guard.value.errorText === null) {
        return null;
    }
    return copy(guard.value.errorText);
}
