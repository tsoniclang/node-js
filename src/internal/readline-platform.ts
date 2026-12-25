export declare class Editor implements ImplicitlyCopyable {
    constructor(
        prompt: string | null,
        terminal: boolean | null,
        historySize: uint32 | null,
        removeHistoryDuplicates: boolean | null,
        crlfDelay: uint32 | null,
        tabSize: uint32 | null
    );
    read(data: uint8[] | null): string[];
    write(text: string): string[];
    output(): string;
    closed(): boolean;
    prompt(preserveCursor: boolean): void;
    getPrompt(): string;
    setPrompt(text: string): void;
    close(): void;
}

export declare function invokeLater(
    callback: owned<(answer: string) => void>,
    answer: string
): void;

export declare function reportUncaught(message: string): void;
