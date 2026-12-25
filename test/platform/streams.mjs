import assert from "node:assert/strict";
import { Writable } from "node:stream";
import { fileURLToPath } from "node:url";
import { hostAdopt, hostClose, hostEnd, hostWrite } from "../../src/stream/platform.mjs";
import { FileOpenGuard } from "../../src/fs/handles.mjs";
import { startWatchNative, watchChanges, watchErrors, closedWatchNative } from "../../src/fs/watch.mjs";
import { compress } from "../../src/zlib.mjs";

// Hold the native callback until after the error, close or wrapper cancellation.
for (const end of [false, true]) {
    for (const event of ["error", "close", "cancel"]) {
        let done;
        const target = new Writable({
            write(chunk, encoding, callback) { done = callback; },
            final(callback) { done = callback; },
        });
        const port = hostAdopt(target, false);
        const pending = end ? hostEnd(port) : hostWrite(port, Uint8Array.of(7));
        assert.equal(typeof done, "function");
        if (event === "cancel") hostClose(port);
        else target.emit(event, Object.assign(new Error("write failed"), { code: "EPIPE" }));
        await assert.rejects(pending, event === "error" ? /^Error: EPIPE:/ : /^Error: ERR_STREAM_PREMATURE_CLOSE:/);
        assert.equal(target.listenerCount("close"), 0);
        hostClose(port);
        assert.equal(target.listenerCount("error"), 0);
        done();
        target.destroy();
    }
}

const path = fileURLToPath(import.meta.url);
const guard = FileOpenGuard.create();
const pending = guard.open(path, "r", false, 0);
guard.cancel();
await assert.rejects(pending, /^Error: ERR_TASK_CLOSED:/);

const delivered = FileOpenGuard.create();
const dropped = await delivered.open(path, "r", true, 0o600);
delivered.cancel();
assert(dropped.isClosed());
await dropped.closeAsync();

const active = FileOpenGuard.create();
const file = await active.open(path, "r", false, 0);
active.disarm();
const read = file.readAsync(null, 6);
file.closeSync();
assert(file.isClosed());
assert.equal(Buffer.from(await read).toString(), "import");
await file.closeAsync();

const handle = startWatchNative(path, false, false);
let message;
watchErrors(handle, error => { message = error.message; });
handle.watcher.emit("error", Object.assign(new Error("watch failed"), { code: "EIO" }));
assert.equal(message, "EIO: watch failed");
await Promise.resolve();
assert(closedWatchNative(handle));
const remove = watchErrors(handle, () => assert.fail("closed watcher"));
remove();
const stop = watchChanges(handle, () => assert.fail("closed watcher"));
stop();

// A misspelled codec name must fail before a dynamic property lookup.
await assert.rejects(compress("unknown", Uint8Array.of(0), {}, false, null), /^Error: ERR_INVALID_ARG_VALUE:/);
