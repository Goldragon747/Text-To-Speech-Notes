<script setup lang="ts">
import type { CleanupMode } from "~/types/note";

const emit = defineEmits<{
    submit: [payload: { rawText: string; cleanupMode: CleanupMode }];
}>();

const rawText = ref("");
const cleanupMode = ref<CleanupMode>("clean");

const modes: Array<{ value: CleanupMode; label: string; description: string }> =
    [
        {
            value: "clean",
            label: "Polish",
            description: "Keep the note natural, just clearer.",
        },
        {
            value: "meeting",
            label: "Meeting",
            description: "Structure into agenda, facts, and follow-up.",
        },
        {
            value: "brief",
            label: "Brief",
            description: "Compress to a short hand-off summary.",
        },
    ];

const submit = () => {
    const value = rawText.value.trim();

    if (!value) {
        return;
    }

    emit("submit", { rawText: value, cleanupMode: cleanupMode.value });
    rawText.value = "";
};
</script>

<template>
    <section class="panel p-6">
        <div class="flex items-start justify-between gap-4">
            <div>
                <p class="label">Typed fallback</p>
                <h2 class="text-3xl text-sand">Drop in a rough note</h2>
            </div>

            <span class="pill">Shared cleanup pipeline</span>
        </div>

        <label class="mt-6 block">
            <span class="label">Raw text</span>
            <textarea
                v-model="rawText"
                class="field min-h-40 resize-none"
                placeholder="need to send the Q2 summary, check if ElevenLabs supports streamed responses, and ask whether I should store the raw transcript or only the cleaned version"
            />
        </label>

        <div class="mt-6 grid gap-3 md:grid-cols-3">
            <button
                v-for="mode in modes"
                :key="mode.value"
                class="rounded-2xl border px-4 py-4 text-left transition"
                :class="
                    cleanupMode === mode.value
                        ? 'border-coral bg-coral/10'
                        : 'border-white/10 bg-white/5 hover:bg-white/10'
                "
                @click="cleanupMode = mode.value"
            >
                <div class="text-sm font-semibold text-sand">
                    {{ mode.label }}
                </div>
                <div class="mt-1 text-sm text-sand/58">
                    {{ mode.description }}
                </div>
            </button>
        </div>

        <div class="mt-6 flex justify-end">
            <button
                class="action-button bg-gold text-ink hover:bg-[#ffd36f]"
                :disabled="!rawText.trim()"
                @click="submit"
            >
                Clean up note
            </button>
        </div>
    </section>
</template>
