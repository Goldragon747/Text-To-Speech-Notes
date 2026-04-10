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

    if (!config.elevenLabsApiKey || !config.elevenLabsVoiceId) {
        return {
            status: "not-configured",
            provider: "demo",
            voiceId: "",
            mimeType: "audio/mpeg",
            message:
                "ElevenLabs is not configured yet. Add credentials in .env and try again.",
        };
    }

    const query = new URLSearchParams({
        output_format: "mp3_44100_128",
    });

    const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${config.elevenLabsVoiceId}?${query.toString()}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "xi-api-key": config.elevenLabsApiKey,
            },
            body: JSON.stringify({
                text: input.cleanedText,
                model_id: "eleven_multilingual_v2",
            }),
        },
    );

    if (!response.ok) {
        const failureText = await response.text();

        throw createError({
            statusCode: response.status,
            statusMessage:
                failureText ||
                "ElevenLabs speech generation failed for an unknown reason.",
        });
    }

    const audioBytes = new Uint8Array(await response.arrayBuffer());
    const mimeType = response.headers.get("content-type") || "audio/mpeg";
    let binary = "";

    for (const byte of audioBytes) {
        binary += String.fromCharCode(byte);
    }

    const audioUrl = `data:${mimeType};base64,${btoa(binary)}`;

    return {
        status: "ready",
        provider: "elevenlabs",
        voiceId: config.elevenLabsVoiceId,
        mimeType,
        audioUrl,
        message: `Generated ElevenLabs playback for ${input.title}.`,
    };
});
