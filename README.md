# Voice Notes Lab

Voice Notes Lab is a Nuxt learning project scaffold for a text-to-speech note app. It already includes:

- A mic-first capture flow using `MediaRecorder`
- A typed fallback flow using the same cleanup contract
- Local note persistence in the browser
- Nuxt server endpoints for transcription, note cleanup, and speech generation
- A note detail page that is ready for ElevenLabs integration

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

Copy `.env.example` to `.env` and fill in any provider keys you want to use.

## Current implementation status

The UI and local storage flow are real. The external provider routes are intentionally scaffolds:

- `server/api/transcribe.post.ts` accepts audio uploads and returns a demo transcript until a speech-to-text provider is added.
- `server/api/cleanup.post.ts` performs a local cleanup transform so the app works before any AI provider is connected.
- `server/api/speech.post.ts` exposes the shape of the ElevenLabs integration without making the real API call yet.

## Suggested next steps

1. Replace the transcription stub with a real speech-to-text provider.
2. Move note persistence from local storage to a deployable database such as Supabase.
3. Implement real ElevenLabs synthesis and decide whether playback should stream or use stored assets.
