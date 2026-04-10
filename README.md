# Voice Notes Lab

Voice Notes Lab is a Nuxt learning project scaffold for a text-to-speech note app. It already includes:

- A mic-first capture flow using `MediaRecorder`
- A typed fallback flow using the same cleanup contract
- Local note persistence in the browser
- Nuxt server endpoints for transcription, note cleanup, and speech generation
- A note detail page that can generate and replay ElevenLabs audio locally

## Stack

- Nuxt
- Tailwind CSS
- TypeScript
- Zod

## Run locally

```bash
npm install
npm run dev
```

Use Node 20.19.0 or newer.

## Environment

Copy `.env.example` to `.env` and fill in any provider keys you want to use. For ElevenLabs playback, set:

```bash
NUXT_ELEVENLABS_API_KEY=your_key_here
NUXT_ELEVENLABS_VOICE_ID=JBFqnCBsd6RMkjVDRZzb
```

## Current implementation status

The UI and local storage flow are real. Provider coverage currently looks like this:

- `server/api/transcribe.post.ts` accepts audio uploads and returns a demo transcript until a speech-to-text provider is added.
- `server/api/cleanup.post.ts` performs a local cleanup transform so the app works before any AI provider is connected.
- `server/api/speech.post.ts` calls ElevenLabs when credentials are present and returns a playable audio data URL for local replay.

## Suggested next steps

1. Replace the transcription stub with a real speech-to-text provider.
2. Move note persistence from local storage to a deployable database such as Supabase.
3. Replace local-only audio persistence with stored assets or streaming if you want to avoid large `localStorage` entries.
