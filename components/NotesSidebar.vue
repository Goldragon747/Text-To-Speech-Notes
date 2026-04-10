<script setup lang="ts">
import type { VoiceNote } from "~/types/note";

const props = defineProps<{
    notes: VoiceNote[];
    tags: string[];
}>();

const search = ref("");
const selectedTag = ref("all");

const filteredNotes = computed(() => {
    const query = search.value.trim().toLowerCase();

    return props.notes.filter((note) => {
        const matchesQuery =
            !query ||
            note.title.toLowerCase().includes(query) ||
            note.cleanedText.toLowerCase().includes(query) ||
            note.summary.toLowerCase().includes(query);

        const matchesTag =
            selectedTag.value === "all" ||
            note.tags.includes(selectedTag.value);

        return matchesQuery && matchesTag;
    });
});

const formatDate = (value: string) =>
    new Intl.DateTimeFormat("en", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(new Date(value));
</script>

<template>
    <aside class="panel h-full p-5">
        <div class="flex items-center justify-between gap-4">
            <div>
                <p class="label">Notes</p>
                <h2 class="text-2xl text-sand">Recent library</h2>
            </div>

            <span class="pill">{{ filteredNotes.length }} items</span>
        </div>

        <input
            v-model="search"
            class="field mt-5"
            placeholder="Search title or summary"
        />

        <div class="mt-4 flex flex-wrap gap-2">
            <button
                class="pill transition"
                :class="
                    selectedTag === 'all'
                        ? 'border-coral/60 bg-coral/10 text-coral'
                        : 'hover:bg-white/5'
                "
                @click="selectedTag = 'all'"
            >
                All
            </button>

            <button
                v-for="tag in tags"
                :key="tag"
                class="pill transition"
                :class="
                    selectedTag === tag
                        ? 'border-coral/60 bg-coral/10 text-coral'
                        : 'hover:bg-white/5'
                "
                @click="selectedTag = tag"
            >
                {{ tag }}
            </button>
        </div>

        <div class="mt-6 space-y-3">
            <NuxtLink
                v-for="note in filteredNotes"
                :key="note.id"
                :to="`/notes/${note.id}`"
                class="block rounded-3xl border border-white/10 bg-black/15 p-4 transition hover:-translate-y-0.5 hover:border-coral/35 hover:bg-black/20"
            >
                <div class="flex items-start justify-between gap-3">
                    <div>
                        <h3 class="text-lg text-sand">{{ note.title }}</h3>
                        <p class="mt-1 text-sm text-sand/60">
                            {{ note.summary }}
                        </p>
                    </div>

                    <span
                        class="rounded-full border border-white/10 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-sand/50"
                    >
                        {{ note.source }}
                    </span>
                </div>

                <div class="mt-4 flex flex-wrap gap-2">
                    <span
                        v-for="tag in note.tags.slice(0, 3)"
                        :key="tag"
                        class="pill border-white/8 bg-white/5 text-sand/65"
                    >
                        {{ tag }}
                    </span>
                </div>

                <div
                    class="mt-4 text-xs uppercase tracking-[0.22em] text-sand/42"
                >
                    {{ formatDate(note.updatedAt) }}
                </div>
            </NuxtLink>

            <div
                v-if="!filteredNotes.length"
                class="rounded-3xl border border-dashed border-white/10 px-4 py-10 text-center text-sm text-sand/55"
            >
                No notes match the current filter.
            </div>
        </div>
    </aside>
</template>
