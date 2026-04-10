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
        transcriptionApiKey: "",
        elevenLabsApiKey: "",
        elevenLabsVoiceId: "",
        public: {
            appName: "Voice Notes Lab",
        },
    },

    tailwindcss: {
        cssPath: "~/assets/css/tailwind.css",
    },
});
