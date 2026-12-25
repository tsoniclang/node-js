import { SocketAddress } from "./addresses";
import { BlockListHandle, blockRules, coded } from "./handles";

export class BlockList {
    private readonly handle: BlockListHandle;

    constructor() {
        this.handle = new BlockListHandle();
    }

    addAddress(this: mut<BlockList>, address: string): void {
        this.addAddress(address, "ipv4");
    }

    addAddress(this: mut<BlockList>, address: string, type: string): void {
        try {
            this.handle.addAddress(address, type);
        } catch (error) {
            throw coded(move(error));
        }
    }

    addSubnet(this: mut<BlockList>, network: string, prefixLength: int32): void {
        this.addSubnet(network, prefixLength, "ipv4");
    }

    addSubnet(this: mut<BlockList>, network: string, prefixLength: int32, type: string): void {
        try {
            this.handle.addSubnet(network, prefixLength, type);
        } catch (error) {
            throw coded(move(error));
        }
    }

    addRange(this: mut<BlockList>, start: string, end: string): void {
        this.addRange(start, end, "ipv4");
    }

    addRange(this: mut<BlockList>, start: string, end: string, type: string): void {
        try {
            this.handle.addRange(start, end, type);
        } catch (error) {
            throw coded(move(error));
        }
    }

    check(address: string): boolean {
        return this.check(address, "ipv4");
    }

    check(address: string, type: string): boolean {
        return this.handle.check(address, type);
    }

    check(address: SocketAddress): boolean {
        return this.check(address.address, address.family);
    }

    check(address: SocketAddress, type: string): boolean {
        return this.check(address);
    }

    rules(): string[] {
        return blockRules(this.handle);
    }
}
