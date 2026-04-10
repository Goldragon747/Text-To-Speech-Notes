import type { CleanupMode, CleanupResult } from "~/types/note";

const stopWords = new Set([
    "a",
    "an",
    "and",
    "as",
    "at",
    "be",
    "for",
    "from",
    "if",
    "in",
    "into",
    "is",
    "it",
    "of",
    "on",
    "or",
    "so",
    "the",
    "to",
    "with",
]);

const normalizeText = (value: string) => value.replace(/\s+/g, " ").trim();

const toSentenceCase = (value: string) => {
    if (!value) {
        return "";
    }

    return value.charAt(0).toUpperCase() + value.slice(1);
};

const splitSentences = (value: string) =>
    normalizeText(value)
        .split(/(?<=[.!?])\s+/)
        .map((part) => part.trim())
        .filter(Boolean);

const pickTags = (value: string) => {
    const words = normalizeText(value)
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .split(/\s+/)
        .filter((word) => word.length > 3 && !stopWords.has(word));

    return [...new Set(words)].slice(0, 4);
};

const buildTitle = (value: string, mode: CleanupMode) => {
    const base = normalizeText(value)
        .replace(/[.!?].*$/, "")
        .split(/\s+/)
        .slice(0, 6)
        .join(" ");

    const prefix =
        mode === "meeting" ? "Meeting" : mode === "brief" ? "Brief" : "Note";

    return `${prefix}: ${toSentenceCase(base || "Untitled thought")}`;
};

export function buildDemoCleanup(
    rawText: string,
    cleanupMode: CleanupMode,
): CleanupResult {
    const normalized = normalizeText(rawText);
    const sentences = splitSentences(normalized);
    const baseSentences = sentences.length ? sentences : [normalized];

    let cleanedText = baseSentences
        .map((sentence) => toSentenceCase(sentence))
        .join(" ");
    let summary = `Polished from ${cleanupMode} mode.`;

    if (cleanupMode === "meeting") {
        const items = baseSentences.map(
            (sentence) => `- ${sentence.replace(/[.!?]+$/, "")}`,
        );
        cleanedText = ["Agenda and takeaways:", ...items].join("\n");
        summary = "Structured into a meeting-style list with direct takeaways.";
    }

    if (cleanupMode === "brief") {
        const excerpt = baseSentences.join(" ");
        cleanedText = toSentenceCase(excerpt.split(/[,.;]/)[0] || excerpt);
        summary = "Compressed into a shorter hand-off summary.";
    }

    return {
        title: buildTitle(normalized, cleanupMode),
        cleanedText,
        summary,
        tags: pickTags(normalized),
    };
}
