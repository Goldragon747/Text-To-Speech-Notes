export type NoteSource = "voice" | "text";

export type CleanupMode = "clean" | "meeting" | "brief";

export type AudioStatus = "idle" | "not-configured" | "ready" | "error";

export interface NoteAudio {
    status: AudioStatus;
    provider: "elevenlabs" | "demo";
    voiceId?: string;
    mimeType?: string;
    audioUrl?: string;
    generatedAt?: string;
    message?: string;
}

export interface VoiceNote {
    id: string;
    title: string;
    source: NoteSource;
    rawInput: string;
    cleanedText: string;
    summary: string;
    tags: string[];
    cleanupMode: CleanupMode;
    transcriptDurationMs?: number;
    transcriptionProvider?: TranscriptionResponse["provider"];
    transcriptionLanguageCode?: string;
    transcriptionLanguageProbability?: number;
    transcriptWordCount?: number;
    createdAt: string;
    updatedAt: string;
    audio: NoteAudio;
}

export interface CleanupResult {
    title: string;
    cleanedText: string;
    summary: string;
    tags: string[];
}

export interface TranscriptionResponse {
    transcript: string;
    durationMs: number;
    provider: "browser-speech" | "demo" | "elevenlabs";
    languageCode?: string;
    languageProbability?: number;
    wordCount?: number;
}

export interface SpeechResponse {
    status: AudioStatus;
    provider: NoteAudio["provider"];
    voiceId: string;
    mimeType: string;
    audioUrl?: string;
    message: string;
}

export interface RecorderPayload {
    blob: Blob;
    durationMs: number;
    mimeType: string;
    previewUrl: string;
    transcript?: string;
    transcriptProvider?: Extract<TranscriptionResponse["provider"], "browser-speech">;
}
