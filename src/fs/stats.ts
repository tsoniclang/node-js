// What `stat` gives, for node:fs and node:fs/promises.
import { Stats as NodeStats } from "fs";
import { Stats } from "../fs";

export function toStats(found: NodeStats): Stats {
    // Node has rounded a larger size already.
    const size = found.size();
    if (size > 9007199254740991) {
        throw new Error("ERR_OUT_OF_RANGE: The size of the file must be at most 9007199254740991");
    }
    return new Stats(
        int64(size),
        found.mtimeMs(),
        found.isFile(),
        found.isDirectory(),
        found.isSymbolicLink()
    );
}
