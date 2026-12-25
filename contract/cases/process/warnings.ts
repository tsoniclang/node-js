import { emitWarning, WarningOptions, WriteStream } from "node:process";

export function main(): void {
    emitWarning("warning one");
    emitWarning("warning two", "AlphaWarning");
    emitWarning("warning three", "BetaWarning", "BETA_CODE");

    let gamma = new WarningOptions();
    gamma.type = "GammaWarning";
    gamma.code = "GAMMA_CODE";
    gamma.detail = "Gamma detail";
    emitWarning("warning four", gamma);

    const plainError = new Error("warning five");
    if (plainError.message !== "warning five") throw new Error("plain Error message mismatch");
    emitWarning(plainError);

    let errorOptions = new WarningOptions();
    errorOptions.type = "GammaWarning";
    errorOptions.code = "ERROR_CODE";
    errorOptions.detail = "Error detail";
    const optionError = new Error("warning six");
    if (optionError.message !== "warning six") throw new Error("option Error message mismatch");
    emitWarning(optionError, errorOptions);

    new WriteStream(false).write("process-warnings-ok\n");
}
