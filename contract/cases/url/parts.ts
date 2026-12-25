import { HttpUrlOptions, QueryEntry } from "node:url";
import { stdout } from "node:process";

export function main(): void {
    const options = new HttpUrlOptions("https:", "api.example.test", "8443", "/v1/items", "user:pass");
    if (options.protocol !== "https:") throw new Error("options protocol");
    if (options.hostname !== "api.example.test") throw new Error("options hostname");
    if (options.port !== "8443") throw new Error("options port");
    if (options.path !== "/v1/items") throw new Error("options path");
    if ((options.auth ?? "") !== "user:pass") throw new Error("options auth");
    const noAuth = new HttpUrlOptions("http:", "plain.example.test", "80", "/health", null);
    if (noAuth.auth !== null || noAuth.protocol !== "http:" || noAuth.path !== "/health") throw new Error("options null auth");
    const entry = new QueryEntry("tag", "blue");
    if (entry.name !== "tag") throw new Error("entry name");
    if (entry.value !== "blue") throw new Error("entry value");
    const other = new QueryEntry("mode", "fast");
    if (other.name !== "mode" || other.value !== "fast") throw new Error("other entry");
    stdout().write("url parts ok\n");
}
