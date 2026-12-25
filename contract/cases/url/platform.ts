import { URL, URLSearchParams, LegacyUrl, parse, format, domainToASCII, domainToUnicode, fileURLToPath, pathToFileURL } from "node:url";
import { stdout } from "node:process";

export function main(): void {
    const params = new URLSearchParams();
    params.append("x", "1");
    params.append("x", "4");
    params.delete("x", "1");
    if (params.has("x", "1") || !params.has("x", "4")) throw new Error("delete by value");
    const made = new LegacyUrl("https:", true, null, null, null, "example.test", null, "", params, null, null, null);
    if (format(made) !== "https://example.test?x=4") throw new Error("empty search");
    const path = parse("x");
    if ((path.pathname ?? "") !== "x") throw new Error("legacy");
    if (URL.canParse("x") || URL.parse("x") !== null) throw new Error("relative");
    const base = "https://example.test/";
    if (!URL.canParse("x", base)) throw new Error("valid base");
    const url = URL.parse("x", base);
    if (url === null || url.href() !== base + "x") throw new Error("URL.parse");
    const absolute = new URL(base);
    absolute.setPort("invalid");
    if (absolute.href() !== base) throw new Error("port changed");
    const file = pathToFileURL("sample");
    if (fileURLToPath(file) !== fileURLToPath(file.href())) throw new Error("file path");
    if (domainToASCII("café.test") !== "xn--caf-dma.test" || domainToUnicode("xn--caf-dma.test") !== "café.test") {
        throw new Error("IDNA");
    }
    stdout().write("ok\n");
}
