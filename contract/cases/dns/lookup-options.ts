import { lookup, LookupOptions, Resolver, ResolverOptions } from "node:dns";
import { lookupAll } from "node:dns/promises";
import { stdout } from "node:process";

export async function main(): Task<void> {
    for (const order of ["verbatim", "ipv4first", "ipv6first"]) {
        let opts = new LookupOptions();
        opts.hints = 0;
        opts.order = order;
        opts.verbatim = false;
        opts.family = 0;
        const result = await lookup("127.0.0.1", opts);
        if (result.address !== "127.0.0.1" || result.family !== 4) throw new Error(order);
        const results = await lookupAll("127.0.0.1", opts);
        if (results.count !== 1 || results[0].address !== result.address || results[0].family !== 4) {
            throw new Error(order + " lookupAll");
        }
    }
    const resolver = new Resolver(new ResolverOptions(-1, 4));
    resolver.cancel();
    stdout().write("resolver-options ok\n");
}
