import { ReadableSource, WritableSink, StreamStage, StreamCompletion } from "./contracts";
import { chooseError } from "./state";

// Link i reads the preceding stage (or the source) and writes stage i (or the destination).
// The chain stays intact until all active transfers and their cleanup have finished.
class Chain {
    private readonly source: origins<ReadableSource, source>;
    private readonly stages: origins<StreamStage[], stages>;
    private readonly destination: origins<WritableSink, destination>;
    private readonly closed: Atomic<boolean>;

    constructor(source: owned<ReadableSource>, stages: owned<StreamStage[]>, destination: owned<WritableSink>) {
        this.source = move(source);
        this.stages = move(stages);
        this.destination = move(destination);
        this.closed = new Atomic<boolean>(false);
    }

    count(): uint32 {
        return this.stages.count;
    }

    read(link: uint32): Task<uint8[] | null> {
        if (link === 0) return this.source.read();
        return this.stages[link - 1].read();
    }

    write(link: uint32, data: owned<uint8[]>): Task<void> {
        if (link === this.stages.count) return this.destination.write(move(data));
        return this.stages[link].write(move(data));
    }

    end(link: uint32): Task<void> {
        if (link === this.stages.count) return this.destination.end();
        return this.stages[link].end();
    }

    close(): void {
        if (this.closed.load()) return;
        this.closed.store(true);
        let failure: string | null = null;
        try {
            this.destination.close();
        } catch (error) {
            failure = copy(error.message);
        }
        let next = this.stages.count;
        while (next > 0) {
            next -= 1;
            try {
                this.stages[next].close();
            } catch (error) {
                failure = copy(error.message);
            }
        }
        this.source.close();
        if (failure !== null) throw new Error(move(failure));
    }
}

async function forward(chain: owned<Shared<Chain>>, link: uint32): Task<void> {
    try {
        while (true) {
            const chunk = await chain.value.read(link);
            if (chunk === null) {
                await chain.value.end(link);
                return;
            }
            await chain.value.write(link, move(chunk));
        }
    } catch (error) {
        // Closing releases adjacent transfers even when this task is not the one being awaited.
        chain.value.close();
        throw move(error);
    }
}

async function runPipeline(chain: owned<Shared<Chain>>): Task<void> {
    let tasks: Task<void>[] = [];
    try {
        let link = chain.value.count();
        while (true) {
            tasks.add(forward(copy(chain), link));
            if (link === 0) break;
            link -= 1;
        }
        let failure: string | null = null;
        while (tasks.count > 0) {
            const task = tasks.remove(tasks.count - 1);
            try {
                await move(task);
            } catch (error) {
                failure = chooseError(failure, error.message);
            }
        }
        if (failure !== null) throw new Error(move(failure));
    } finally {
        try {
            tasks.clear();
        } finally {
            chain.value.close();
        }
    }
}

export function pipeline(source: owned<ReadableSource>, destination: owned<WritableSink>): Task<void> {
    const stages: StreamStage[] = [];
    return pipeline(move(source), move(stages), move(destination));
}

export function pipeline(
    source: owned<ReadableSource>,
    stage: owned<StreamStage>,
    destination: owned<WritableSink>
): Task<void> {
    const stages: StreamStage[] = [move(stage)];
    return pipeline(move(source), move(stages), move(destination));
}

export function pipeline(
    source: owned<ReadableSource>,
    stages: owned<StreamStage[]>,
    destination: owned<WritableSink>
): Task<void> {
    return runPipeline(new Shared<Chain>(new Chain(move(source), move(stages), move(destination))));
}

export async function finished(stream: owned<StreamCompletion>): Task<void> {
    await stream.finished();
}
