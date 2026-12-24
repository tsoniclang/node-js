import { randomBytes } from "node:crypto";
import { stdout } from "node:process";

export function main(): void {
    try {
        randomBytes(2147483648);
        stdout().write("not thrown\n");
    } catch (error) {
        if (error.message.startsWith("ERR_OUT_OF_RANGE: ")) {
            stdout().write("true\n");
        } else {
            stdout().write("false\n");
        }
    }
}
