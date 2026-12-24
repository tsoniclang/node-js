import { hash } from "node:crypto";
import { stdout } from "node:process";

export function main(): void {
    try {
        hash("sha999", "abc");
        stdout().write("not thrown\n");
    } catch (error) {
        if (error.message.startsWith("ERR_INVALID_ARG_VALUE: ")) {
            stdout().write("true\n");
        } else {
            stdout().write("false\n");
        }
    }
}
