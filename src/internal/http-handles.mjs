export { globalAgentInstance } from "../http/agent-native.mjs";
export * from "../http/messages-native.mjs";
export * from "../http/events-native.mjs";
export * from "../http/stream-native.mjs";

export { ServerHandle } from "./net-handles.mjs";

export function messageStream(message) {
    return message;
}

export function duplexStream(socket) {
    return socket;
}
