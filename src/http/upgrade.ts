import type { Duplex as NodeDuplex } from "stream";
import type { Duplex } from "../stream";
import { duplexFromNative as streamDuplexFromNative } from "../internal/stream";
import { duplexStream } from "../internal/http-handles";

export function duplexFromNative(socket: NodeDuplex): Duplex {
    return streamDuplexFromNative(duplexStream(socket));
}
