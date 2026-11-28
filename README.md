# SatyaVaani

<p align="center">
  <img src="public/brand/satyavaani-mark.svg" alt="SatyaVaani voice and fact-check logo" width="112" height="112" />
</p>

A voice-first fake news / misinformation checker for Indian smartphone users.

SatyaVaani helps people check claims shared in WhatsApp messages, videos, and social media. The prototype accepts spoken or manually entered claims, asks the user to confirm the transcript, and returns a short verdict with a reason and source information. It is designed for Hindi, English, Hinglish, Marathi, and Tamil, with a simple voice-first experience for users who may prefer speaking to typing.

> **Prototype status:** Fact-checking currently uses a small local mock dataset. Example sources and dates are placeholders, not live fact-check results. The optional Google Fact Check API key is not yet connected to a real API call.

## Live app

Try the hosted prototype at **[satya-vaani.vercel.app](https://satya-vaani.vercel.app/)**. It demonstrates the voice and manual claim-checking flows using the local sample dataset. Verdicts and source details are prototype examples, not live fact-check results. Chrome or Edge on desktop provides the broadest browser feature support.

## Current prototype features

- Browser speech recognition and spoken responses where the browser supports the Web Speech API.
- Manual text entry, audio/video upload with in-browser Whisper transcription, and transcript confirmation.
- Desktop screen capture with OCR, plus desktop tab-audio capture as an experimental flow. Both depend on browser `getDisplayMedia()` support.
- Mock claim matching with True, False, Misleading, and Unverified verdicts.
- Recent checks stored in browser `localStorage` and a small pending queue for claims submitted while offline.
- PWA manifest and a minimal service worker for the app shell.

### Platform notes

- Chrome or Edge on desktop provides the broadest prototype support. Live speech recognition depends on browser support and may use an internet connection.
- Upload transcription runs in the browser and downloads the Whisper-tiny model the first time it is used; this can take a while and uses additional bandwidth and storage.
- Screen capture, OCR input, and tab-audio capture are only shown when the browser exposes `getDisplayMedia()`. Android browsers generally do not support this flow; use paste or upload instead.
- The mock dataset is for demonstrating the flow, not for making real-world decisions. Treat verdicts and listed sources as prototype content.

## Requirements

For local development, install Node.js 20 or newer and npm. Docker Desktop with Docker Compose is an alternative and does not require a local Node.js installation.

## Installation and setup

Clone or download the repository, then open a terminal in the project root (`satyavaani/`).

### Run locally

```bash
npm install && npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Next.js may choose another port if 3000 is already in use; use the URL printed in the terminal.

To make a production build locally:

```bash
npm run build
npm start
```

### Run with Docker Compose

```bash
docker compose up --build
```

Then open [http://localhost:3000](http://localhost:3000). The Compose configuration treats `.env` as optional, so the application starts without one.

### Environment variables

No API key is required to run the prototype. If you need a local environment file for future API work, copy `.env.example` to `.env` and add your value:

```env
GOOGLE_FACTCHECK_API_KEY=your_key_here_optional
```

The Google Fact Check Tools API integration is not implemented yet; setting this variable does not enable live fact-checking in the current prototype. Keep real secrets out of source control.

## Using the app

1. Start from the home screen and choose the microphone, **Paste message**, **Upload audio/video**, or a supported desktop capture option.
2. Review the transcript and confirm that it matches the claim you want to check.
3. Read or listen to the mock verdict and reason. Expand the sources for details, share the correction text, or start a new question.
4. Find recent checks under **Purane sawaal**. They are saved in this browser only.

The first audio/video upload may need to download the Whisper model before transcription begins. Screen and tab capture require the browser’s permission and an explicit selection in its sharing dialog.

## Project structure

```text
app/                 Next.js App Router pages, styles, and API route
components/           Voice, confirmation, manual input, verdict, and history UI
lib/                  Speech, transcription, OCR, matching, and language helpers
data/mockClaims.json  Prototype claim dataset
public/               PWA manifest, service worker, and icons
Dockerfile            Multi-stage Node 20 Alpine image
docker-compose.yml    Local container setup
```

## Technology

- Next.js 14 App Router and TypeScript
- React 18 and Tailwind CSS
- Web Speech API for supported live speech recognition and speech synthesis
- Transformers.js with Whisper-tiny for uploaded/captured audio transcription
- Tesseract.js for client-side OCR
- Local JSON mock claims and a Next.js API route
- Hand-written PWA manifest and service worker (no `next-pwa` package)

## Scope and limitations

This is a hackathon prototype. It does not include accounts, a database, a production fact-check backend, WhatsApp posting, analytics, or a native Android app. History and pending checks are browser-local. The desktop capture features rely on browser APIs and cannot be relied on in Android browsers. The mock claim matcher only recognizes claims represented in its small sample dataset; unrelated claims return Unverified.

<!-- See [PROJECT_FOUNDATION.md](./PROJECT_FOUNDATION.md) for the product goals, agreed prototype behavior, and technical decisions, and [AGENT_PROMPTS.md](./AGENT_PROMPTS.md) for the implementation prompt library. -->



