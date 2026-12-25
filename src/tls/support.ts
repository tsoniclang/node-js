import { AddressInfo } from "../net";
import {
    NativePort,
    StreamReader,
    closeNative
} from "../internal/stream";

export function addressInfoOf(
    text: string | null,
    family: string | null,
    port: uint32 | null
): AddressInfo | null {
    if (text === null) {
        return null;
    }
    return new AddressInfo(
        text,
        family === null ? "" : family,
        port === null ? 0 : port
    );
}

export async function* tlsSocketValues(
    port: owned<NativePort>,
    reader: owned<StreamReader>
): AsyncSequence<uint8[]> {
    let complete = false;
    try {
        while (true) {
            const chunk = await reader.read();
            if (chunk === null) {
                complete = true;
                return;
            }
            yield move(chunk);
        }
    } finally {
        if (!complete) {
            closeNative(port);
        }
    }
}
