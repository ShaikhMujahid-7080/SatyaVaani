# SatyaVaani — Project Foundation

> **Paste this entire file as the first message to any new AI coding agent session** (GitHub Copilot Agent mode, or any other). It gives the agent the context it needs without re-explaining the project every time. Keep this file updated as the project evolves — treat it as the single source of truth.

---

## 1. What we are building

**SatyaVaani** — a voice-first fake news / misinformation checker for Indian smartphone users. A user speaks or pastes a claim (from WhatsApp, a video, social media), and the app replies with a short spoken verdict — **True / False / Misleading / Unverified** — plus the source it checked against.

**Hackathon:** Wispr Flow Hackathon, Round 2. Deadline: **30 Nov, 11:59 PM**.

## 2. The problem and users (do not re-litigate this — it's fixed from Round 1)

- Fake news spreads through WhatsApp, Facebook, YouTube forwards in India, especially during elections/emergencies.
- **Primary users:** rural smartphone users, senior citizens, people with low digital literacy — more comfortable speaking than typing/reading.
- **Languages to support in the prototype:** Hindi, English, Hinglish (mixed), Marathi, Tamil. Auto-detect — never force a language picker first.
- **Accents:** regional Indian English and Hindi, elderly/soft speech.

## 3. Platform decision (final — do not revisit)

We are building a **Progressive Web App (PWA)**, not separate native apps.

**Why:** one codebase runs in a browser on Windows immediately (no install) and can be "Add to Home Screen" installed on Android. It satisfies the hackathon's "no install/config needed" rule with just a URL. It can later be wrapped with **Capacitor** into a real Android APK for the finale without a rewrite — so this prototype is the production foundation, not a throwaway.

**Known platform limitation (accept this, do not try to "fix" it with more code):**
Screen OCR and tab-audio capture use the browser's `getDisplayMedia()` API. **This works on desktop Chrome/Edge (Windows) but Android mobile browsers do not support it at all.** This is a hard OS/browser restriction.
- **Desktop:** screen-content OCR and tab-audio capture work live.
- **Android:** the same two features fall back to manual input — user pastes the on-screen text, or uploads/shares the video/audio file or a screenshot. This is **not a separate feature**, it's the same manual-entry UI (section 5, point 3) acting as the Android path for points 1 and 2.

## 4. Hackathon submission constraints (the agent MUST satisfy these — check before every commit)

- [ ] GitHub repo is **public**.
- [ ] `docker-compose.yml` at repo root, starts the app with **one command** (`docker compose up`).
- [ ] App is exposed on a mapped port (e.g. `3000:3000`) and that port shows **our app**, not a default/blank server page.
- [ ] App **starts and shows its main screen with zero secret keys set**. Any feature that needs a key (e.g. the optional real fact-check API) must degrade to "key not set — using offline sample data", never crash.
- [ ] If using env vars, provide `.env.example` with placeholder values. The app must boot with **no `.env` file at all**.
- [ ] At least ~300 lines of **our own original code** (not boilerplate from `create-next-app` alone).
- [ ] Demo video ≤ 3 minutes, YouTube public/unlisted.
- [ ] Pitch deck PDF — text-based key points (not just images), covering: problem/solution, users & rough size, dependencies & what happens if they get costly/stop working, launch plan.
- [ ] Live link is optional but worth a small bonus if it works (e.g. deploy to Vercel after the prototype is solid).

## 5. Features (prototype scope — see section 7 for what's explicitly OUT of scope for now)

1. **Screen content check (desktop):** capture what's on screen via `getDisplayMedia()`, OCR it with Tesseract.js, extract the claim, check it.
2. **Video/audio on screen (desktop, stretch goal):** capture tab audio, transcribe it, check the claim in it. *(See section 6 for why this is harder than it sounds — treat as a stretch goal, not a day-1 requirement.)*
3. **Manual entry interface:** paste text, upload an audio/video file, or type a question. This is the **primary** interface and the Android fallback for 1 and 2 — build this first and make it solid.
4. **Voice conversation flow:** speak the question, app confirms what it heard, speaks back the verdict. Core to the "voice-first" pitch — see Activity 2 flow below.

### The voice flow (already agreed in Activity 2 — implement this exactly)
1. **Home:** big mic button ("Bolkar poochiye / Ask by speaking") + "Paste message" + "Upload audio/video" buttons.
2. **Input:** user speaks / pastes / uploads. Clips are transcribed, transcript shown on screen.
3. **Confirm:** app repeats back what it heard, by voice and on screen, with Yes/No. User can also just say "haan"/"nahi".
4. **Claim extraction:** pull out the core claim. If multiple claims, ask which one (max 3 offered).
5. **Checking:** "Jaanch ho rahi hai..." animation while matching against the fact-check data.
6. **Answer:** verdict card (icon + colour) + a spoken reply of ≤3 sentences, in the same language/mix the user used.
7. **Next:** "Aur batao" (more detail) / "Sach share karo" (shareable correction text) / "Naya sawaal".

### Error handling (already agreed — implement exactly)
- Low speech confidence / noise → "Aawaz saaf nahi aayi. Phone paas rakhkar dobara boliye." + show a live waveform.
- Mixed language → reply in the dominant language, keep English loanwords as spoken.
- Misheard at confirmation → retry once, then offer a text box or a yes/no keyword question.
- Not a claim (greeting/opinion) → ask them to state a message or claim to check.
- Silence 8s → gentle prompt once, then return home.
- No internet → queue the question, say it'll answer once online.
- Thin/no evidence → never say "True". Default to "Unverified — don't forward."

## 6. Tech stack (fixed — do not substitute without updating this file)

| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js 14 (App Router) + TypeScript** | One app, API routes double as a lightweight backend, deploys free on Vercel later. |
| Styling | **Tailwind CSS** | Fast to build mobile-first UI, low agent error rate. |
| PWA installability | **Hand-written `public/manifest.json` + `public/sw.js`**, registered manually in `app/layout.tsx`. **Do NOT use the `next-pwa` package** — it has App Router config issues that a free-tier agent will struggle to debug under deadline. | Fewer moving parts = fewer agent mistakes. |
| Speech-to-text (live mic) & text-to-speech | **Web Speech API** (`SpeechRecognition` + `SpeechSynthesis`) — built into Chrome/Edge, zero key, zero cost. | Free, keyless, works on desktop Chrome and Android Chrome. |
| Speech-to-text (uploaded/captured audio clips, incl. tab audio) | **`@xenova/transformers`, Whisper-tiny model, runs fully client-side (WASM/WebGPU)** | Handles arbitrary audio blobs (Web Speech API can't transcribe a file/blob, only live mic). Free, keyless, downloads once (~40-75MB) then cached by the browser. |
| OCR (screen text) | **Tesseract.js** (client-side WASM) | Free, keyless, runs in-browser. |
| Fact-check data | **Local mock dataset, `data/mockClaims.json`, ~15 sample claims with verdict + sources.** Matched via simple keyword/fuzzy matching. | Always works for the demo, zero key required. |
| Fact-check data (optional, production-ready hook) | **Google Fact Check Tools API**, called from a server-side API route (`app/api/factcheck/route.ts`), key read from `GOOGLE_FACTCHECK_API_KEY` env var. If missing → fall back to mock dataset and show "using offline sample data". | Satisfies "feature can show key-not-set" rule exactly; upgrade path is just setting the env var later. |
| Containerization | **Dockerfile + `docker-compose.yml`**, port `3000:3000` | Required by the hackathon. |

**Honest risk to flag in the pitch deck:** the live mic flow (Web Speech API) requires an internet connection in Chrome (it calls Google's speech servers in the background even though it's "free" and keyless) — note this under "what it depends on" in the pitch deck.

## 7. Explicitly OUT of scope for the prototype (do not build these yet — they're in `AGENT_PROMPTS.md` Phase 2)

- No user accounts / login / database. History is kept in browser `localStorage` only (last 10 checks).
- No real backend server beyond Next.js API routes.
- No WhatsApp Business API integration (the "Sach share karo" button just copies/share-sheets text, it doesn't post anywhere).
- No production-grade multilingual ASR (Bhashini etc.) — Web Speech API + Whisper-tiny is enough for the demo.
- No analytics, no accuracy-auditing dashboard.
- No native Android APK (Capacitor wrap) — that's a finale task, not a Round 2 task.

## 8. Folder structure (agents: follow this exactly, don't reorganize)

```
satyavaani/
├── app/
│   ├── page.tsx                  # Home / mic screen
│   ├── layout.tsx                # Registers manifest + service worker
│   ├── globals.css
│   └── api/
│       └── factcheck/route.ts    # POST claim -> verdict (mock or real API)
├── components/
│   ├── MicButton.tsx
│   ├── ConfirmDialog.tsx
│   ├── VerdictCard.tsx
│   ├── HistoryList.tsx
│   ├── LanguageToggle.tsx
│   ├── ManualEntryPanel.tsx
│   ├── ScreenCaptureButton.tsx    # desktop only, feature-detected
│   └── TabAudioCaptureButton.tsx  # desktop only, stretch goal
├── lib/
│   ├── speech.ts                  # Web Speech API wrapper (STT + TTS)
│   ├── whisper.ts                 # transformers.js Whisper wrapper (clips/tab audio)
│   ├── ocr.ts                     # Tesseract.js wrapper
│   ├── claimMatcher.ts            # match transcript/text to mock dataset
│   ├── languageDetect.ts          # script/keyword based language guess
│   └── types.ts
├── data/
│   └── mockClaims.json
├── public/
│   ├── manifest.json
│   ├── sw.js
│   └── icons/
├── Dockerfile
├── docker-compose.yml
├── .env.example
├── PROJECT_FOUNDATION.md          # this file
├── AGENT_PROMPTS.md               # the prompt library
└── README.md
```

## 9. Build timeline (3 days to deadline)

- **Day 1 (Nov 28):** Prompts 1–3 — scaffold, voice flow UI, mock fact-check logic. Get a clickable, speakable end-to-end loop working.
- **Day 2 (Nov 29):** Prompts 4–6 — manual entry, screen OCR, noise/accent/mixed-language handling, Docker. If ahead of schedule, attempt the tab-audio stretch prompt.
- **Day 3 (Nov 30, before end of day):** Fresh `docker compose up` test on a clean clone, record the 3-minute demo video, write the pitch deck, push final commit, submit before 11:59 PM. Build in buffer time — do not start anything new this day.

## 10. Status tracker (update this checklist as prompts complete — keep it current for the next agent session)

- [ ] Prompt 1 — Project scaffold + PWA shell + Docker
- [ ] Prompt 2 — Voice flow UI (mic, confirm, verdict card, history)
- [ ] Prompt 3 — Mock fact-check data + claim matching + TTS reply
- [ ] Prompt 4 — Manual entry interface (paste/upload)
- [ ] Prompt 5 — Screen OCR capture (desktop)
- [ ] Prompt 6 — Noise / accent / mixed-language / misheard-input handling
- [ ] Prompt 7 (stretch) — Tab audio capture + Whisper transcription
- [ ] Docker clean-clone test passed
- [ ] Demo video recorded
- [ ] Pitch deck written
- [ ] Submitted

---
*When you start a new agent session, paste this file, then open `AGENT_PROMPTS.md` and give the next unchecked prompt.*
