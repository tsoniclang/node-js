import { Wake } from "../internal/wake";

export function prematureCloseMessage(): string {
    return "ERR_STREAM_PREMATURE_CLOSE: Premature close";
}

export function destroyedMessage(): string {
    return "ERR_STREAM_DESTROYED: The stream is destroyed";
}

export function busyReadMessage(): string {
    return "ERR_STREAM_BUSY: A read is already pending";
}

export function writeAfterEndMessage(): string {
    return "ERR_STREAM_WRITE_AFTER_END: Write after end";
}

export function isPrematureClose(message: string): boolean {
    return message.startsWith("ERR_STREAM_PREMATURE_CLOSE");
}

export function chooseError(current: string | null, incoming: string): string {
    if (current === null) {
        return copy(incoming);
    }
    if (isPrematureClose(current) && !isPrematureClose(incoming)) {
        return copy(incoming);
    }
    return copy(current);
}

export class WaitTicket implements Copyable {
    readonly id: uint64;
    readonly wake: Wake;

    constructor(id: uint64, wake: owned<Wake>) {
        this.id = id;
        this.wake = move(wake);
    }
}

export class WaiterSet {
    private nextId: uint64;
    private items: WaitTicket[];

    constructor() {
        this.nextId = 0;
        this.items = [];
    }

    add(this: mut<WaiterSet>): WaitTicket {
        this.nextId += 1;
        const ticket = new WaitTicket(this.nextId, new Wake());
        this.items.add(copy(ticket));
        return move(ticket);
    }

    remove(this: mut<WaiterSet>, id: uint64): void {
        let index: uint32 = 0;
        while (index < this.items.count) {
            if (this.items[index].id === id) {
                this.items.remove(index);
                return;
            }
            index += 1;
        }
    }

    drain(this: mut<WaiterSet>): Wake[] {
        let wakes: Wake[] = [];
        wakes.reserve(this.items.count);
        for (let i: uint32 = 0; i < this.items.count; i += 1) {
            wakes.add(copy(this.items[i].wake));
        }
        this.items.clear();
        return move(wakes);
    }
}

export class SerialGate {
    private nextId: uint64;
    private tickets: WaitTicket[];

    constructor() {
        this.nextId = 0;
        this.tickets = [];
    }

    add(this: mut<SerialGate>): WaitTicket {
        this.nextId += 1;
        const ticket = new WaitTicket(this.nextId, new Wake());
        this.tickets.add(copy(ticket));
        return move(ticket);
    }

    isFirst(this: mut<SerialGate>, id: uint64): boolean {
        if (this.tickets.count === 0) {
            return false;
        }
        return this.tickets[0].id === id;
    }

    leave(this: mut<SerialGate>, id: uint64): Wake[] {
        let wasFirst = false;
        if (this.tickets.count > 0 && this.tickets[0].id === id) {
            wasFirst = true;
        }
        let index: uint32 = 0;
        while (index < this.tickets.count) {
            if (this.tickets[index].id === id) {
                this.tickets.remove(index);
                break;
            }
            index += 1;
        }
        let wakes: Wake[] = [];
        if (wasFirst && this.tickets.count > 0) {
            wakes.add(copy(this.tickets[0].wake));
        }
        return move(wakes);
    }

    failAll(this: mut<SerialGate>): Wake[] {
        let wakes: Wake[] = [];
        wakes.reserve(this.tickets.count);
        for (let i: uint32 = 0; i < this.tickets.count; i += 1) {
            wakes.add(copy(this.tickets[i].wake));
        }
        this.tickets.clear();
        return move(wakes);
    }
}

export class ByteQueue {
    private chunks: uint8[][];
    private head: uint32;
    private bytes: uint64;

    constructor() {
        this.chunks = [];
        this.head = 0;
        this.bytes = 0;
    }

    byteCount(): uint64 {
        return this.bytes;
    }

    isEmpty(): boolean {
        return this.head >= this.chunks.count;
    }

    push(this: mut<ByteQueue>, chunk: owned<uint8[]>): void {
        this.bytes += uint64(chunk.count);
        this.chunks.add(move(chunk));
    }

    take(this: mut<ByteQueue>): uint8[] | null {
        if (this.head >= this.chunks.count) {
            return null;
        }
        let empty: uint8[] = [];
        const chunk = replace(this.chunks[this.head], move(empty));
        this.head += 1;
        this.bytes -= uint64(chunk.count);
        if (this.head === this.chunks.count) {
            this.chunks.clear();
            this.head = 0;
        } else if (this.head >= this.chunks.count - this.head) {
            let remaining: uint8[][] = [];
            remaining.reserve(this.chunks.count - this.head);
            for (let i: uint32 = this.head; i < this.chunks.count; i += 1) {
                let blank: uint8[] = [];
                const moved = replace(this.chunks[i], move(blank));
                remaining.add(move(moved));
            }
            this.chunks = move(remaining);
            this.head = 0;
        }
        return move(chunk);
    }

    clear(this: mut<ByteQueue>): void {
        this.chunks.clear();
        this.head = 0;
        this.bytes = 0;
    }
}

export function appendWakes(target: mut<Wake[]>, source: owned<Wake[]>): void {
    for (let i: uint32 = 0; i < source.count; i += 1) {
        target.add(copy(source[i]));
    }
}

export function wakeAll(wakes: owned<Wake[]>): void {
    for (let i: uint32 = 0; i < wakes.count; i += 1) {
        wakes[i].wake();
    }
}
