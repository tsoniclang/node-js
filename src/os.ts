import {
    EOL as nodeEOL,
    arch as nodeArch,
    availableParallelism as nodeAvailableParallelism,
    homedir as nodeHomedir,
    hostname as nodeHostname,
    platform as nodePlatform,
    tmpdir as nodeTmpdir
} from "os";

export function EOL(): string { return nodeEOL(); }

export function arch(): string { return nodeArch(); }

export function availableParallelism(): uint32 { return uint32(nodeAvailableParallelism()); }

export function homedir(): string { return nodeHomedir(); }

export function hostname(): string { return nodeHostname(); }

export function platform(): string { return nodePlatform(); }

export function tmpdir(): string { return nodeTmpdir(); }
