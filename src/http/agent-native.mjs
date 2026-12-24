import { Agent as NodeAgent, globalAgent as nodeGlobalAgent } from "http";
import { coded } from "./base-native.mjs";

export class AgentOptions {
    constructor() {
        return {
            keepAlive: null,
            keepAliveMsecs: null,
            maxSockets: null,
            maxTotalSockets: null,
            maxFreeSockets: null,
            timeout: null,
            scheduling: null
        };
    }
}

export class Agent {
    #native;

    constructor(options, internal) {
        if (internal !== undefined) {
            this.#native = internal;
            return;
        }
        if (options === undefined || options === null) {
            this.#native = new NodeAgent();
            return;
        }
        if (options.scheduling !== null && options.scheduling !== undefined) {
            if (options.scheduling !== "fifo" && options.scheduling !== "lifo") {
                throw new Error("ERR_INVALID_ARG_VALUE: The scheduling must be fifo or lifo");
            }
        }
        if (options.maxSockets !== null && options.maxSockets !== undefined && options.maxSockets < 1) {
            throw new Error("ERR_OUT_OF_RANGE: The maxSockets must be at least 1");
        }
        if (options.maxTotalSockets !== null && options.maxTotalSockets !== undefined && options.maxTotalSockets < 1) {
            throw new Error("ERR_OUT_OF_RANGE: The maxTotalSockets must be at least 1");
        }
        if (options.maxFreeSockets !== null && options.maxFreeSockets !== undefined && options.maxFreeSockets < 1) {
            throw new Error("ERR_OUT_OF_RANGE: The maxFreeSockets must be at least 1");
        }
        const nativeOptions = {};
        if (options.keepAlive !== null && options.keepAlive !== undefined) {
            nativeOptions.keepAlive = options.keepAlive;
        }
        if (options.keepAliveMsecs !== null && options.keepAliveMsecs !== undefined) {
            nativeOptions.keepAliveMsecs = options.keepAliveMsecs;
        }
        if (options.maxSockets !== null && options.maxSockets !== undefined) {
            nativeOptions.maxSockets = options.maxSockets;
        }
        if (options.maxTotalSockets !== null && options.maxTotalSockets !== undefined) {
            nativeOptions.maxTotalSockets = options.maxTotalSockets;
        }
        if (options.maxFreeSockets !== null && options.maxFreeSockets !== undefined) {
            nativeOptions.maxFreeSockets = options.maxFreeSockets;
        }
        if (options.timeout !== null && options.timeout !== undefined) {
            nativeOptions.timeout = options.timeout;
        }
        if (options.scheduling !== null && options.scheduling !== undefined) {
            nativeOptions.scheduling = options.scheduling;
        }
        try {
            this.#native = new NodeAgent(nativeOptions);
        } catch (error) {
            throw coded(error);
        }
    }

    destroy() {
        try {
            this.#native.destroy();
        } catch (error) {
            throw coded(error);
        }
    }

    static nativeOf(agent) {
        return agent.#native;
    }
}

export function globalAgentInstance() {
    return new Agent(null, nodeGlobalAgent);
}
