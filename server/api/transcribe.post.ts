export default defineEventHandler(async (event) => {
    const parts = await readMultipartFormData(event);

    if (!parts?.length) {
        throw createError({
            statusCode: 400,
            statusMessage: "Expected an audio upload.",
        });
    }

    const audio = parts.find((part) => part.name === "audio");
    const duration = parts.find((part) => part.name === "durationMs");

    if (!audio?.data) {
        throw createError({
            statusCode: 400,
            statusMessage: "Missing audio file in form data.",
        });
    }

    const durationMs = Number.parseInt(
        duration?.data?.toString("utf8") || "0",
        10,
    );
    const config = useRuntimeConfig(event);

    if (config.transcriptionApiKey) {
        return {
            transcript:
                "Real transcription provider not implemented yet. Replace this branch with your speech-to-text API call and keep the returned contract the same.",
            durationMs,
            provider: "configured-stub",
        };
    }

    return {
        transcript:
            "Demo transcript: capture the moving pieces, confirm the next action, and keep the provider seam on the server so the browser stays simple.",
        durationMs,
        provider: "demo",
    };
});
