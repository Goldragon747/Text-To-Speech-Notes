<script setup lang="ts">
import type { RecorderPayload } from "~/types/note";

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface BrowserSpeechRecognitionAlternative {
    transcript: string;
}

interface BrowserSpeechRecognitionResult {
    isFinal: boolean;
    0: BrowserSpeechRecognitionAlternative;
    length: number;
}

interface BrowserSpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: ArrayLike<BrowserSpeechRecognitionResult>;
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
    error: string;
}

interface BrowserSpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start: () => void;
    stop: () => void;
    abort: () => void;
}

const emit = defineEmits<{
    recorded: [payload: RecorderPayload];
}>();

const getSpeechRecognitionConstructor = () => {
    if (!import.meta.client) {
        return null;
    }

    const browserWindow = window as Window & {
        SpeechRecognition?: BrowserSpeechRecognitionConstructor;
        webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
    };

    return (
        browserWindow.SpeechRecognition ||
        browserWindow.webkitSpeechRecognition ||
        null
    );
};

const isSupported = computed(
    () => import.meta.client && "MediaRecorder" in window,
);
const supportsLiveTranscript = computed(() =>
    Boolean(getSpeechRecognitionConstructor()),
);
const isRecording = ref(false);
const durationMs = ref(0);
const recorderError = ref("");
const previewUrl = ref("");
const finalTranscript = ref("");
const interimTranscript = ref("");

let mediaRecorder: MediaRecorder | null = null;
let mediaStream: MediaStream | null = null;
let speechRecognition: BrowserSpeechRecognition | null = null;
let timerId: number | null = null;
let startedAt = 0;
let resolveRecognitionStop: (() => void) | null = null;
const chunks: BlobPart[] = [];

const transcriptText = computed(() =>
    [finalTranscript.value, interimTranscript.value]
        .join(" ")
        .replace(/\s+/g, " ")
        .trim(),
);

const stopTimer = () => {
    if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
    }
};

const resetPreview = () => {
    if (previewUrl.value) {
        URL.revokeObjectURL(previewUrl.value);
        previewUrl.value = "";
    }
};

const releaseStream = () => {
    mediaStream?.getTracks().forEach((track) => track.stop());
    mediaStream = null;
};

const resolveTranscriptStop = () => {
    if (resolveRecognitionStop) {
        resolveRecognitionStop();
        resolveRecognitionStop = null;
    }
};

const stopLiveTranscript = async () => {
    if (!speechRecognition) {
        return;
    }

    const pendingStop = new Promise<void>((resolve) => {
        const timeoutId = window.setTimeout(() => {
            resolveRecognitionStop = null;
            resolve();
        }, 500);

        resolveRecognitionStop = () => {
            window.clearTimeout(timeoutId);
            resolve();
        };
    });

    speechRecognition.stop();
    await pendingStop;
};

const resetTranscript = () => {
    finalTranscript.value = "";
    interimTranscript.value = "";
};

const startLiveTranscript = () => {
    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();

    resetTranscript();

    if (!SpeechRecognitionCtor) {
        return;
    }

    speechRecognition = new SpeechRecognitionCtor();
    speechRecognition.continuous = true;
    speechRecognition.interimResults = true;
    speechRecognition.lang = "en-US";

    speechRecognition.addEventListener("result", (event) => {
        const { results } = event as BrowserSpeechRecognitionEvent;
        let nextFinalTranscript = "";
        let nextInterimTranscript = "";

        for (let index = 0; index < results.length; index += 1) {
            const result = results[index];

            if (!result) {
                continue;
            }

            const text = result[0]?.transcript?.trim();

            if (!text) {
                continue;
            }

            if (result.isFinal) {
                nextFinalTranscript = `${nextFinalTranscript} ${text}`.trim();
            } else {
                nextInterimTranscript = `${nextInterimTranscript} ${text}`.trim();
            }
        }

        finalTranscript.value = nextFinalTranscript;
        interimTranscript.value = nextInterimTranscript;
    });

    speechRecognition.addEventListener("error", (event) => {
        const { error } = event as BrowserSpeechRecognitionErrorEvent;

        if (error === "aborted" || error === "no-speech") {
            return;
        }

        recorderError.value =
            "Recording worked, but live browser transcription was unavailable for this clip.";
    });

    speechRecognition.addEventListener("end", () => {
        speechRecognition = null;
        resolveTranscriptStop();
    });

    try {
        speechRecognition.start();
    } catch {
        speechRecognition = null;
    }
};

const startRecording = async () => {
    recorderError.value = "";
    resetPreview();
    resetTranscript();
    durationMs.value = 0;

    try {
        mediaStream = await navigator.mediaDevices.getUserMedia({
            audio: true,
        });
        mediaRecorder = new MediaRecorder(mediaStream);
        chunks.length = 0;

        mediaRecorder.addEventListener("dataavailable", (event) => {
            if (event.data.size > 0) {
                chunks.push(event.data);
            }
        });

        mediaRecorder.addEventListener("stop", async () => {
            await stopLiveTranscript();

            const mimeType = mediaRecorder?.mimeType || "audio/webm";
            const blob = new Blob(chunks, { type: mimeType });

            previewUrl.value = URL.createObjectURL(blob);
            emit("recorded", {
                blob,
                durationMs: durationMs.value,
                mimeType,
                previewUrl: previewUrl.value,
                transcript: transcriptText.value || undefined,
                transcriptProvider: transcriptText.value
                    ? "browser-speech"
                    : undefined,
            });

            stopTimer();
            releaseStream();
            isRecording.value = false;
        });

        startLiveTranscript();
        mediaRecorder.start();
        startedAt = Date.now();
        isRecording.value = true;
        timerId = window.setInterval(() => {
            durationMs.value = Date.now() - startedAt;
        }, 120);
    } catch (error) {
        recorderError.value =
            error instanceof Error
                ? error.message
                : "Microphone permission was denied.";
        releaseStream();
    }
};

const stopRecording = () => {
    if (!mediaRecorder || mediaRecorder.state === "inactive") {
        return;
    }

    mediaRecorder.stop();
};

const clearRecording = () => {
    stopTimer();
    resetPreview();
    resetTranscript();
    durationMs.value = 0;
    recorderError.value = "";
};

const durationLabel = computed(() => {
    const totalSeconds = Math.floor(durationMs.value / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
});

onBeforeUnmount(() => {
    speechRecognition?.abort();
    resolveTranscriptStop();
    stopTimer();
    resetPreview();
    releaseStream();
});
</script>

<template>
    <section class="panel relative overflow-hidden p-6">
        <div
            class="absolute right-4 top-4 rounded-full border border-coral/30 bg-coral/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-coral">
            Mic first
        </div>

        <div class="flex items-start justify-between gap-4">
            <div>
                <p class="label">Voice capture</p>
                <h2 class="text-3xl text-sand">Record a note fragment</h2>
                <p class="mt-3 max-w-xl text-sm leading-6 text-sand/68">
                    Capture rough thoughts first. When the browser supports
                    speech recognition, the app can use a live transcript right
                    away while the server transcription route remains a
                    replaceable provider seam.
                </p>
            </div>

            <div
                class="hidden rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-sand/60 lg:block">
                {{ durationLabel }}
            </div>
        </div>

        <div class="mt-8 flex flex-wrap items-center gap-3">
            <button class="action-button bg-coral text-ink hover:bg-[#ff936f]" :disabled="!isSupported || isRecording"
                @click="startRecording">
                Start recording
            </button>

            <button class="action-button border border-white/10 bg-white/5 text-sand hover:bg-white/10"
                :disabled="!isRecording" @click="stopRecording">
                Stop and keep clip
            </button>

            <button class="action-button border border-white/10 bg-transparent text-sand/80 hover:bg-white/5"
                @click="clearRecording">
                Clear clip
            </button>
        </div>

        <div class="mt-6 flex items-end gap-2">
            <div v-for="index in 12" :key="index" class="h-12 w-2 rounded-full bg-teal/60"
                :class="isRecording ? 'animate-pulsebar' : 'opacity-35'"
                :style="{ animationDelay: `${index * 70}ms` }" />
        </div>

        <p v-if="!isSupported"
            class="mt-5 rounded-2xl border border-amber-300/30 bg-amber-200/10 px-4 py-3 text-sm text-amber-100">
            This browser does not expose MediaRecorder, so voice capture will
            not work until you switch to a compatible browser.
        </p>

        <p v-else-if="recorderError"
            class="mt-5 rounded-2xl border border-rose-300/30 bg-rose-300/10 px-4 py-3 text-sm text-rose-100">
            {{ recorderError }}
        </p>

        <audio v-if="previewUrl" :src="previewUrl" controls class="mt-6 w-full opacity-90" />

        <p v-if="previewUrl && transcriptText"
            class="mt-4 rounded-2xl border border-teal/25 bg-teal/10 px-4 py-3 text-sm text-teal">
            Live transcript preview: {{ transcriptText }}
        </p>

        <p v-else-if="previewUrl && !supportsLiveTranscript"
            class="mt-4 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-sand/68">
            This browser captured the clip, but not a live transcript. The app
            will need a real server transcription provider before it can save
            what you actually said.
        </p>
    </section>
</template>
