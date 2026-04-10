interface ElevenLabsTranscriptionResponse {
    text?: string;
    transcription?: string;
    language_code?: string;
    language_probability?: number;
    words?: Array<{ text?: string; type?: string }>;
}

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

    if (!config.transcriptionApiKey) {
        throw createError({
            statusCode: 503,
            statusMessage:
                "Speech-to-text is not configured. Add NUXT_TRANSCRIPTION_API_KEY to enable server transcription.",
        });
    }

    {
        const formData = new FormData();
        const fileExtension = audio.filename?.split(".").pop() || "webm";
        const mimeType = audio.type || "audio/webm";

        formData.append("model_id", "scribe_v2");
        formData.append(
            "file",
            new Blob([audio.data], { type: mimeType }),
            audio.filename || `voice-note.${fileExtension}`,
        );
        formData.append("language_code", "en");

        const response = await fetch(
            "https://api.elevenlabs.io/v1/speech-to-text?enable_logging=true",
            {
                method: "POST",
                headers: {
                    "xi-api-key": config.transcriptionApiKey,
                },
                body: formData,
            },
        );

        if (!response.ok) {
            const failureText = await response.text();

            throw createError({
                statusCode: response.status,
                statusMessage:
                    failureText ||
                    "ElevenLabs transcription failed for an unknown reason.",
            });
        }

        const payload =
            (await response.json()) as ElevenLabsTranscriptionResponse;
        const transcript = (payload.text || payload.transcription || "").trim();
        const wordCount = payload.words
            ? payload.words.filter((word) => word.type === "word").length
            : transcript.split(/\s+/).filter(Boolean).length;

        if (!transcript) {
            throw createError({
                statusCode: 502,
                statusMessage:
                    "ElevenLabs returned an empty transcription for this clip.",
            });
        }

        return {
            transcript,
            durationMs,
            provider: "elevenlabs",
            languageCode: payload.language_code,
            languageProbability: payload.language_probability,
            wordCount,
        };
    }
});
