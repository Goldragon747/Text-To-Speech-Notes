<script setup lang="ts">
import type {
    CleanupMode,
    CleanupResult,
    RecorderPayload,
    TranscriptionResponse,
} from "~/types/note";

const { createNote, hydrate, notes, recentTags } = useNotes();
const router = useRouter();

const latestRecording = ref<RecorderPayload | null>(null);
const voiceMode = ref<CleanupMode>("clean");
const voiceStatus = ref<"idle" | "loading" | "error">("idle");
const typedStatus = ref<"idle" | "loading" | "error">("idle");
const statusMessage = ref("");

onMounted(() => {
    hydrate();
});

const handleRecorded = (payload: RecorderPayload) => {
    latestRecording.value = payload;
    statusMessage.value = payload.transcript?.trim()
        ? "Clip captured with a live browser transcript. Send it through cleanup when you are ready."
        : "Clip captured. Send it through ElevenLabs transcription when you are ready.";
};

const runCleanup = async (rawText: string, cleanupMode: CleanupMode) => {
    return await $fetch<CleanupResult>("/api/cleanup", {
        method: "POST",
        body: {
            rawText,
            cleanupMode,
        },
    });
};

const submitTyped = async (payload: {
    rawText: string;
    cleanupMode: CleanupMode;
}) => {
    typedStatus.value = "loading";
    statusMessage.value = "Cleaning up typed note...";

    try {
        const cleanup = await runCleanup(payload.rawText, payload.cleanupMode);
        const note = createNote({
            source: "text",
            rawInput: payload.rawText,
            cleanupMode: payload.cleanupMode,
            cleanup,
        });

        typedStatus.value = "idle";
        statusMessage.value = "Typed note saved. Opening the detail view.";
        await router.push(`/notes/${note.id}`);
    } catch (error) {
        typedStatus.value = "error";
        statusMessage.value =
            error instanceof Error
                ? error.message
                : "Could not clean up the typed note.";
    }
};

const submitVoice = async () => {
    if (!latestRecording.value) {
        return;
    }

    voiceStatus.value = "loading";
    statusMessage.value = "Transcribing and structuring the recorded clip...";

    try {
        let transcription: TranscriptionResponse;

        if (latestRecording.value.transcript?.trim()) {
            transcription = {
                transcript: latestRecording.value.transcript.trim(),
                durationMs: latestRecording.value.durationMs,
                provider:
                    latestRecording.value.transcriptProvider ||
                    "browser-speech",
                wordCount: latestRecording.value.transcript
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean).length,
            };
        } else {
            const formData = new FormData();
            formData.append(
                "audio",
                latestRecording.value.blob,
                `voice-note.${latestRecording.value.mimeType.split("/")[1] || "webm"}`,
            );
            formData.append("durationMs", `${latestRecording.value.durationMs}`);

            transcription = await $fetch<TranscriptionResponse>(
                "/api/transcribe",
                {
                    method: "POST",
                    body: formData,
                },
            );
        }

        const cleanup = await runCleanup(
            transcription.transcript,
            voiceMode.value,
        );
        const note = createNote({
            source: "voice",
            rawInput: transcription.transcript,
            cleanupMode: voiceMode.value,
            cleanup,
            transcriptDurationMs: latestRecording.value.durationMs,
            transcriptionProvider: transcription.provider,
            transcriptionLanguageCode: transcription.languageCode,
            transcriptionLanguageProbability:
                transcription.languageProbability,
            transcriptWordCount: transcription.wordCount,
        });

        latestRecording.value = null;
        voiceStatus.value = "idle";
        statusMessage.value = "Voice note saved. Opening the cleaned result.";
        await router.push(`/notes/${note.id}`);
    } catch (error) {
        voiceStatus.value = "error";
        statusMessage.value =
            error instanceof Error
                ? error.message
                : "Could not process the recording.";
    }
};

const voiceModes: Array<{ value: CleanupMode; label: string }> = [
    { value: "clean", label: "Polish naturally" },
    { value: "meeting", label: "Structure like a meeting recap" },
    { value: "brief", label: "Compress to a short brief" },
];
</script>

<template>
    <main class="mx-auto max-w-7xl px-6 py-10 lg:px-10">
        <section class="grid gap-6 xl:grid-cols-[1.25fr_0.85fr]">
            <div class="space-y-6">
                <header class="panel p-7">
                    <div class="flex flex-wrap items-start justify-between gap-6">
                        <div>
                            <p class="label">Nuxt demo scaffold</p>
                            <h1 class="max-w-3xl text-5xl leading-tight text-sand md:text-6xl">
                                Capture a rough thought, refine it, and wire
                                speech in behind clean server seams.
                            </h1>
                        </div>

                        <div class="space-y-3 text-sm text-sand/60">
                            <div class="pill">Nuxt routing + server APIs</div>
                            <div class="pill">Tailwind-first interface</div>
                            <div class="pill">Voice and text entry paths</div>
                        </div>
                    </div>

                    <p class="mt-6 max-w-3xl text-base leading-7 text-sand/72">
                        The UI is live now, local note persistence is in place,
                        and the external provider routes are scaffolded so you
                        can swap the cleanup handler later while keeping the
                        live ElevenLabs transcription and playback flow behind
                        clean server seams.
                    </p>
                </header>

                <VoiceCaptureCard @recorded="handleRecorded" />

                <section class="panel p-6">
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p class="label">Voice pipeline</p>
                            <h2 class="text-3xl text-sand">
                                Process the latest clip
                            </h2>
                        </div>

                        <div class="flex flex-wrap gap-2">
                            <button v-for="mode in voiceModes" :key="mode.value" class="pill transition" :class="voiceMode === mode.value
                                ? 'border-coral/60 bg-coral/10 text-coral'
                                : 'hover:bg-white/5'
                                " @click="voiceMode = mode.value">
                                {{ mode.label }}
                            </button>
                        </div>
                    </div>

                    <div class="mt-5 rounded-3xl border border-white/10 bg-black/15 p-5 text-sm text-sand/70">
                        <p v-if="latestRecording">
                            Latest clip is ready. Duration:
                            {{
                                Math.round(latestRecording.durationMs / 100) /
                                10
                            }}s.
                            <template v-if="latestRecording.transcript">
                                Transcript preview:
                                "{{ latestRecording.transcript }}"
                            </template>
                        </p>
                        <p v-else>
                            Record a clip above, then send it through
                            transcription and cleanup.
                        </p>
                    </div>

                    <div class="mt-6 flex flex-wrap items-center justify-between gap-4">
                        <p class="text-sm text-sand/55">
                            {{
                                statusMessage ||
                                "Choose a cleanup mode before processing voice notes."
                            }}
                        </p>

                        <button class="action-button bg-teal text-ink hover:bg-[#8ce2dd]" :disabled="!latestRecording || voiceStatus === 'loading'
                            " @click="submitVoice">
                            {{
                                voiceStatus === "loading"
                                    ? "Processing..."
                                    : "Transcribe and save"
                            }}
                        </button>
                    </div>
                </section>

                <TypedNoteCard @submit="submitTyped" />

                <div class="grid gap-4 md:grid-cols-3">
                    <section class="panel p-5 md:col-span-2">
                        <p class="label">Why this scaffold matters</p>
                        <h2 class="text-2xl text-sand">
                            What you can learn next from here
                        </h2>
                        <ul class="mt-4 space-y-3 text-sm leading-6 text-sand/68">
                            <li>
                                Extend the transcription metadata with segment
                                timings or speaker details if you want richer
                                note context.
                            </li>
                            <li>
                                Move note persistence from local storage to
                                Supabase once you want a deployable
                                multi-session data layer.
                            </li>
                            <li>
                                Connect speech generation on the note detail
                                page and decide whether you want streamed
                                playback or generated assets.
                            </li>
                        </ul>
                    </section>

                    <section class="panel p-5">
                        <p class="label">Status</p>
                        <h2 class="text-2xl text-sand">Current state</h2>
                        <div class="mt-4 space-y-3 text-sm text-sand/68">
                            <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Notes stored locally in the browser.
                            </div>
                            <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Transcription and playback run through
                                ElevenLabs when credentials are configured.
                            </div>
                            <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Detail page is ready for playback integration.
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            <NotesSidebar :notes="notes" :tags="recentTags" />
        </section>
    </main>
</template>
