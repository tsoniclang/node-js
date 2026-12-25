import assert from "node:assert/strict";
import { once } from "node:events";
import { isMainThread } from "node:worker_threads";
import { onBeforeExitNative, onOutputResize, onUnhandledNative, onWarningNative } from "../../src/process.mjs";
import { onInputError, onOutputDrain, onOutputError, setUserId } from "../../src/process/native.mjs";
import { createBroadcastChannel, channelClose, createMessageChannel, createWorker,
    onChannelMessageError, onPortMessageError, onWorkerMessageError, portClose } from "../../src/worker_threads.mjs";

if (isMainThread) {
    const calls = [];
    const remove = [
        onInputError(error => calls.push(error.message)),
        onOutputError(false, error => calls.push(error.message)),
        onOutputResize(false, () => calls.push("resize")),
        onOutputDrain(false, () => calls.push("drain")),
        onUnhandledNative(reason => calls.push(reason)),
        onBeforeExitNative(() => assert.fail("beforeExit after removal")),
        onWarningNative(() => assert.fail("warning after removal")),
    ];
    process.stdin.emit("error", new Error("read error"));
    process.stdout.emit("error", new Error("write error"));
    process.stdout.emit("resize");
    process.stdout.emit("drain");
    process.emit("unhandledRejection", new Error("rejected"), Promise.resolve());
    remove.forEach(close => close());
    assert.deepEqual(calls, ["read error", "write error", "resize", "drain", "rejected"]);

    const { handle } = createWorker(new URL(import.meta.url), {
        env: null, stdin: null, stdout: null, stderr: null, name: null,
        maxOldGenerationSizeMb: null, maxYoungGenerationSizeMb: null, codeRangeSizeMb: null, stackSizeMb: null,
    }, null, null, null);
    const exited = once(handle.worker, "exit");
    const { port1, port2 } = createMessageChannel();
    const broadcast = createBroadcastChannel("message-errors-" + process.pid);
    const messages = [];
    const report = error => messages.push(error.message);
    const detach = [onWorkerMessageError(handle, report), onPortMessageError(port1, report),
        onChannelMessageError(broadcast, report)];
    handle.worker.emit("messageerror", new Error("worker"));
    port1.port.emit("messageerror", new Error("port"));
    broadcast.channel.dispatchEvent(new MessageEvent("messageerror", { data: new Error("broadcast") }));
    detach.forEach(close => close());
    portClose(port1);
    portClose(port2);
    channelClose(broadcast);
    assert.deepEqual(messages, ["worker", "port", "broadcast"]);
    assert.deepEqual(await exited, [0]);
} else {
    assert.throws(() => process.setuid(process.getuid()), { code: "ERR_WORKER_UNSUPPORTED_OPERATION" });
    assert.throws(() => setUserId(0, false, process.getuid(), ""), /^Error: ERR_WORKER_UNSUPPORTED_OPERATION:/);
}
