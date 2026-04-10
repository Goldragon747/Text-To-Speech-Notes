const env = (
    globalThis as typeof globalThis & {
        process?: { env?: Record<string, string | undefined> };
    }
).process?.env || {};

export default defineNuxtConfig({
    compatibilityDate: "2026-04-09",
    devtools: { enabled: true },
    modules: ["@nuxtjs/tailwindcss"],
    css: ["~/assets/css/tailwind.css"],

    app: {
        head: {
            title: "Voice Notes Lab",
            meta: [
                {
                    name: "description",
                    content:
                        "A Nuxt demo for capturing voice notes, cleaning them up with AI, and reading them back with ElevenLabs.",
                },
            ],
        },
    },

    runtimeConfig: {
        aiCleanupApiKey: "",
        transcriptionApiKey:
            env.NUXT_TRANSCRIPTION_API_KEY ||
            env.NUXT_ELEVENLABS_API_KEY ||
            env.NUXT_ELEVEN_LABS_API_KEY ||
            "",
        elevenLabsApiKey:
            env.NUXT_ELEVENLABS_API_KEY ||
            env.NUXT_ELEVEN_LABS_API_KEY ||
            "",
        elevenLabsVoiceId:
            env.NUXT_ELEVENLABS_VOICE_ID ||
            env.NUXT_ELEVEN_LABS_VOICE_ID ||
            "",
        public: {
            appName: "Voice Notes Lab",
        },
    },

    tailwindcss: {
        cssPath: "~/assets/css/tailwind.css",
    },
});
