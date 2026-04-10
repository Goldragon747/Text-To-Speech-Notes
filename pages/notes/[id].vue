<script setup lang="ts">
import type { SpeechResponse } from "~/types/note";

const route = useRoute();
const router = useRouter();
const { getNoteById, hydrate, removeNote, updateNote } = useNotes();

const noteId = computed(() => route.params.id as string);
const note = computed(() => getNoteById(noteId.value));
const editableText = ref("");
const speechStatus = ref<"idle" | "loading" | "error">("idle");
const speechMessage = ref("");
const audioUrl = computed(() => note.value?.audio.audioUrl || "");

onMounted(() => {
    hydrate();
});

watch(
    note,
    (value) => {
        editableText.value = value?.cleanedText || "";
    },
    { immediate: true },
);

const saveEdit = () => {
    if (!note.value) {
        return;
    }

    updateNote(note.value.id, {
        cleanedText: editableText.value.trim(),
    });

    speechMessage.value = "Cleaned note updated locally.";
};

const generateSpeech = async () => {
    if (!note.value) {
        return;
    }

    speechStatus.value = "loading";
    speechMessage.value = "Generating speech with ElevenLabs...";

    try {
        const result = await $fetch<SpeechResponse>("/api/speech", {
            method: "POST",
            body: {
                noteId: note.value.id,
                title: note.value.title,
                cleanedText:
                    editableText.value.trim() || note.value.cleanedText,
            },
        });

        updateNote(note.value.id, {
            cleanedText: editableText.value.trim() || note.value.cleanedText,
            audio: {
                status: result.status,
                provider: result.provider,
                voiceId: result.voiceId,
                mimeType: result.mimeType,
                audioUrl: result.audioUrl,
                generatedAt: new Date().toISOString(),
                message: result.message,
            },
        });

        speechStatus.value = result.status === "error" ? "error" : "idle";
        speechMessage.value = result.message;
    } catch (error) {
        speechStatus.value = "error";
        speechMessage.value =
            error instanceof Error
                ? error.message
                : "Could not reach the speech route.";
    }
};

const deleteNote = async () => {
    if (!note.value) {
        return;
    }

    removeNote(note.value.id);
    await router.push("/");
};

const formatDate = (value: string) =>
    new Intl.DateTimeFormat("en", {
        month: "long",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(new Date(value));
</script>

<template>
    <main class="mx-auto max-w-5xl px-6 py-10 lg:px-10">
        <div v-if="note" class="space-y-6">
            <header class="panel p-7">
                <div class="flex flex-wrap items-start justify-between gap-5">
                    <div>
                        <NuxtLink to="/" class="label inline-block">Back to capture</NuxtLink>
                        <h1 class="mt-2 text-5xl text-sand">
                            {{ note.title }}
                        </h1>
                        <p class="mt-4 max-w-3xl text-base leading-7 text-sand/70">
                            {{ note.summary }}
                        </p>
                    </div>

                    <div class="space-y-3 text-sm text-sand/58">
                        <div class="pill">{{ note.source }} input</div>
                        <div class="pill">{{ formatDate(note.updatedAt) }}</div>
                    </div>
                </div>

                <div class="mt-6 flex flex-wrap gap-2">
                    <span v-for="tag in note.tags" :key="tag" class="pill">{{
                        tag
                    }}</span>
                </div>
            </header>

            <section class="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
                <section class="panel p-6">
                    <div class="flex items-center justify-between gap-4">
                        <div>
                            <p class="label">Cleaned note</p>
                            <h2 class="text-3xl text-sand">Editable output</h2>
                        </div>

                        <button class="action-button border border-white/10 bg-white/5 text-sand hover:bg-white/10"
                            @click="saveEdit">
                            Save local edit
                        </button>
                    </div>

                    <textarea v-model="editableText" class="field mt-6 min-h-[24rem] resize-none" />

                    <div class="mt-6 rounded-3xl border border-white/10 bg-black/15 p-5">
                        <p class="label">Original input</p>
                        <p class="text-sm leading-7 text-sand/65">
                            {{ note.rawInput }}
                        </p>
                    </div>
                </section>

                <section class="space-y-6">
                    <section class="panel p-6">
                        <p class="label">Playback</p>
                        <h2 class="text-3xl text-sand">Speech generation</h2>
                        <p class="mt-4 text-sm leading-6 text-sand/65">
                            Generate a spoken version of the cleaned note and
                            keep the returned audio available for local replay.
                        </p>

                        <div class="mt-6 rounded-3xl border border-white/10 bg-black/15 p-4 text-sm text-sand/70">
                            <div class="flex items-center justify-between gap-3">
                                <span>Provider</span>
                                <span class="pill">{{
                                    note.audio.provider
                                }}</span>
                            </div>
                            <div class="mt-3 flex items-center justify-between gap-3">
                                <span>Status</span>
                                <span class="pill">{{
                                    note.audio.status
                                }}</span>
                            </div>
                            <p class="mt-4 text-sand/58">
                                {{
                                    speechMessage ||
                                    note.audio.message ||
                                    "No speech request has been made yet."
                                }}
                            </p>

                            <audio v-if="audioUrl" :src="audioUrl" controls class="mt-4 w-full" />
                        </div>

                        <button class="action-button mt-6 w-full bg-coral text-ink hover:bg-[#ff936f]"
                            :disabled="speechStatus === 'loading'" @click="generateSpeech">
                            {{
                                speechStatus === "loading"
                                    ? "Generating speech..."
                                    : "Generate playback"
                            }}
                        </button>
                    </section>

                    <section class="panel p-6">
                        <p class="label">Metadata</p>
                        <div class="space-y-3 text-sm text-sand/68">
                            <div v-if="note.transcriptionProvider"
                                class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Transcription provider:
                                {{ note.transcriptionProvider }}
                            </div>
                            <div v-if="note.transcriptionLanguageCode"
                                class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Language:
                                {{ note.transcriptionLanguageCode.toUpperCase() }}
                                <template v-if="note.transcriptionLanguageProbability">
                                    ({{ Math.round(note.transcriptionLanguageProbability * 100) }}% confidence)
                                </template>
                            </div>
                            <div v-if="note.transcriptWordCount"
                                class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Transcript words: {{ note.transcriptWordCount }}
                            </div>
                            <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Cleanup mode: {{ note.cleanupMode }}
                            </div>
                            <div class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Created: {{ formatDate(note.createdAt) }}
                            </div>
                            <div v-if="note.transcriptDurationMs"
                                class="rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
                                Clip length:
                                {{
                                    Math.round(
                                        note.transcriptDurationMs / 100,
                                    ) / 10
                                }}
                                seconds
                            </div>
                        </div>

                        <button
                            class="action-button mt-6 w-full border border-rose-300/30 bg-rose-300/10 text-rose-100 hover:bg-rose-300/15"
                            @click="deleteNote">
                            Delete note
                        </button>
                    </section>
                </section>
            </section>
        </div>

        <div v-else class="panel p-8 text-center">
            <h1 class="text-3xl text-sand">Note not found</h1>
            <p class="mt-3 text-sand/65">
                The selected note may have been removed from local storage.
            </p>
            <NuxtLink to="/" class="action-button mt-6 bg-coral text-ink hover:bg-[#ff936f]">Return home</NuxtLink>
        </div>
    </main>
</template>
