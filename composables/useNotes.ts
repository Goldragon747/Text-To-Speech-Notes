import type { CleanupMode, CleanupResult, VoiceNote } from "~/types/note";

const STORAGE_KEY = "voice-notes-lab";

const starterNotes: VoiceNote[] = [
    {
        id: "welcome-note",
        title: "Welcome to Voice Notes Lab",
        source: "text",
        rawInput:
            "Turn quick fragments into notes, then wire in real transcription and speech providers as you build.",
        cleanedText:
            "Turn quick fragments into usable notes, then progressively replace the demo endpoints with real transcription and speech providers as the app matures.",
        summary: "Starter note for the Nuxt demo scaffold.",
        tags: ["demo", "nuxt", "roadmap"],
        cleanupMode: "clean",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        audio: {
            status: "not-configured",
            provider: "demo",
            message:
                "Connect ElevenLabs to generate spoken playback for notes.",
        },
    },
];

export function useNotes() {
    const notes = useState<VoiceNote[]>("voice-notes", () => starterNotes);
    const hydrated = useState<boolean>("voice-notes-hydrated", () => false);
    const watchAttached = useState<boolean>(
        "voice-notes-watch-attached",
        () => false,
    );

    const hydrate = () => {
        if (!import.meta.client || hydrated.value) {
            return;
        }

        const saved = window.localStorage.getItem(STORAGE_KEY);

        if (saved) {
            try {
                notes.value = JSON.parse(saved) as VoiceNote[];
            } catch {
                notes.value = starterNotes;
            }
        }

        hydrated.value = true;
    };

    if (import.meta.client && !hydrated.value) {
        hydrate();
    }

    if (import.meta.client && !watchAttached.value) {
        watch(
            notes,
            (value) => {
                if (!hydrated.value) {
                    return;
                }

                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
            },
            { deep: true },
        );

        watchAttached.value = true;
    }

    const createNote = (input: {
        source: VoiceNote["source"];
        rawInput: string;
        cleanupMode: CleanupMode;
        cleanup: CleanupResult;
        transcriptDurationMs?: number;
        transcriptionProvider?: VoiceNote["transcriptionProvider"];
        transcriptionLanguageCode?: VoiceNote["transcriptionLanguageCode"];
        transcriptionLanguageProbability?: VoiceNote["transcriptionLanguageProbability"];
        transcriptWordCount?: VoiceNote["transcriptWordCount"];
    }) => {
        const timestamp = new Date().toISOString();

        const note: VoiceNote = {
            id: crypto.randomUUID(),
            title: input.cleanup.title,
            source: input.source,
            rawInput: input.rawInput,
            cleanedText: input.cleanup.cleanedText,
            summary: input.cleanup.summary,
            tags: input.cleanup.tags,
            cleanupMode: input.cleanupMode,
            transcriptDurationMs: input.transcriptDurationMs,
            transcriptionProvider: input.transcriptionProvider,
            transcriptionLanguageCode: input.transcriptionLanguageCode,
            transcriptionLanguageProbability:
                input.transcriptionLanguageProbability,
            transcriptWordCount: input.transcriptWordCount,
            createdAt: timestamp,
            updatedAt: timestamp,
            audio: {
                status: "idle",
                provider: "elevenlabs",
            },
        };

        notes.value = [note, ...notes.value];

        return note;
    };

    const updateNote = (id: string, patch: Partial<VoiceNote>) => {
        notes.value = notes.value.map((note) => {
            if (note.id !== id) {
                return note;
            }

            return {
                ...note,
                ...patch,
                updatedAt: new Date().toISOString(),
            };
        });
    };

    const removeNote = (id: string) => {
        notes.value = notes.value.filter((note) => note.id !== id);
    };

    const getNoteById = (id: string) =>
        notes.value.find((note) => note.id === id);

    const recentTags = computed(() => {
        const seen = new Set<string>();

        for (const note of notes.value) {
            for (const tag of note.tags) {
                seen.add(tag);
            }
        }

        return [...seen].slice(0, 8);
    });

    return {
        notes,
        hydrate,
        createNote,
        updateNote,
        removeNote,
        getNoteById,
        recentTags,
    };
}
