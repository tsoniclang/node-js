import { rejects, doesNotReject } from "node:assert";
import { stdout } from "node:process";

async function fail(): Task<void> { throw new Error("expected"); }
async function pass(): Task<void> {}

export async function main(): Task<void> {
    await rejects(fail);
    await doesNotReject(pass);
    try { await rejects(pass, "missing rejection"); }
    catch (error) { stdout().write(error.message + "\n"); }
}
