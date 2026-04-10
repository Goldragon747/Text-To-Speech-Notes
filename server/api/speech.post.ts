import { z } from "zod";

const requestSchema = z.object({
    noteId: z.string().min(1),
    title: z.string().min(1),
    cleanedText: z.string().min(1),
});

export default defineEventHandler(async (event) => {
    const body = await readBody(event);
    const input = requestSchema.parse(body);
    const config = useRuntimeConfig(event);

    if (config.elevenLabsApiKey && config.elevenLabsVoiceId) {
        return {
            status: "not-configured",
            provider: "elevenlabs",
            voiceId: config.elevenLabsVoiceId,
            mimeType: "audio/mpeg",
            message: `Credentials exist for ${input.title}, but the actual ElevenLabs request is still a scaffold. Replace this handler with the provider call and persist the response as a generated asset or stream.`,
        };
    }

    return {
        status: "not-configured",
        provider: "demo",
        voiceId: "",
        mimeType: "audio/mpeg",
        message:
            "ElevenLabs is not configured yet. Add credentials in .env, then replace this stub with the real synthesis request and playback strategy.",
    };
});
