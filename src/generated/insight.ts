// node scripts/generate-insight.mjs で生成。
export type ExternalInsight = {
    source: string;
    edges: {
        from: string;
        to: string;
        kind: string;
        propagation: "forward" | "backward" | "both";
        weight: number;
        metadata?: Record<string, unknown> | undefined;
        evidence?: {
            kind: string;
            detail: string;
            filePath?: string | undefined;
            line?: number | undefined;
            endLine?: number | undefined;
            symbolId?: string | undefined;
            llmConfidence?: number | undefined;
        }[] | undefined;
    }[];
    sourceVersion?: string | undefined;
    generatedAt?: string | undefined;
    anchorMapping?: {
        domainId: string;
        filePaths: string[];
        symbolIds?: string[] | undefined;
        symbols?: {
            symbolId: string;
            filePath: string;
            startLine: number;
            endLine: number;
        }[] | undefined;
        artifactId?: string | undefined;
    }[] | undefined;
};
export type InsightQuery = {
    projectRoot: string;
    changedFiles?: string[] | undefined;
    changedSymbols?: string[] | undefined;
    artifactIds?: string[] | undefined;
    evidencePolicy?: {
        exclude?: string[] | undefined;
    } | undefined;
};
