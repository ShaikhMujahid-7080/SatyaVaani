# HyperFrames Composition Brief: SatyaVaani

## Objective
Create a 20-second launch-style brag film for SatyaVaani, showing its real claim-entry → confirmation → sample-verdict experience in a restrained, polished style.

## Output
- Composition directory: `brag-output-2026-11-29-005632/composition/`
- Rendered video: `brag-output-2026-11-29-005632/brag.mp4`
- Format: landscape — 1920x1080, 30fps
- Duration: 20 seconds

## Source Material
- Project root: `D:\React Projects\SatyaVaani`
- Primary files read: `app/page.tsx`, `components/ConfirmDialog.tsx`, `components/VerdictCard.tsx`, `app/globals.css`, `public/icons/icon-192.png`
- Product name: SatyaVaani
- Tagline / strongest claim: “Suna hua har message, pehle jaanchiye”
- Key UI or visual moment to recreate: paste panel → confirmation card → `Abhi pushti nahi` result and the prototype-source footer
- Copy that must appear verbatim:
  - “Suna hua har message, pehle jaanchiye”
  - “Sawaal confirm karein”
  - “Haan, check karo”
  - “Abhi pushti nahi”
  - “Abhi koi bharosemand source nahi mila. Ise aage forward na karein.”
  - “Sources prototype ke placeholder hain”
  - “Sach jaaniye, soch samajhkar share kijiye”
- Sample message: the fictional, non-personal example “Kya suraj paschim se ugta hai?”

## Creative Direction
- Tone preset: polished
- Creative direction: a quiet, trustworthy pause before the forward button
- Interpretation: measured motion, soft green light, readable Romanized Hindi, and no claims beyond the prototype's own interface.
- Angle: Use a single fictional message to show the actual entry and confirmation flow, then present the sample result with its prototype-source caveat in the same shot.
- Hook: the actual hero line lands beside the SV app mark.
- Outro: the product's own tagline with the site address.
- Avoid:
  - Generic SaaS language
  - Abstract filler visuals
  - Invented accuracy, trust, or verification claims
  - Real source records or personal information

## Visual Identity
- Background: `#f7faf7`
- Text: `#0f172a`
- Accent: `#138808`
- Secondary gradient colors: `#eaf6e9`, `#ffffff`, `#fff8e7`
- Display font: UI sans-serif / system sans
- Body font: UI sans-serif / system sans
- Visual references from the project: the `public/icons/icon-192.png` SV mark; the pale green-to-white-to-cream hero panel; rounded white cards and emerald controls.
- LOOK: polished app interface; pale green `#f7faf7` canvas, slate `#0f172a` type, saturated green `#138808` actions, system sans; rounded mobile-first cards with restrained soft shadows and lots of breathing room.

## Storyboard
Use `brag-plan.md` as the creative contract.

Scene summary:
1. The pause — 2.5s — source hero line with SV mark
2. Paste the message — 4s — actual input field and fictional example claim
3. Confirm what you meant — 3.5s — actual confirm wording and simulated tap
4. See the sample result — 7s — actual verdict, caution copy, and placeholder-source note
5. Share thoughtfully — 3s — actual SV mark, tagline, and site address

## Audio
- Audio role: warm, steady bed with sparse interface accents
- Audio arc: calm introduction → soft interaction taps → restrained result accent → gentle logo close
- Music: `assets/music/happy-beats-business-moves-vol-12-by-ende-dot-app.mp3`
- Music treatment: 0.28 volume, 0s start, 0.5s fade in; fade over the final 0.7s
- Music cue guidance: bundled preset `assets/music/cues/happy-beats-business-moves-vol-12-by-ende-dot-app.music-cues.json` (~110 BPM); 8.74s confirm action, 10.93s result reveal, 17.47s logo landing. Typed claim timing may land near 4.39s and 4.91s, followed by a readable hold.
- Audio-reactive treatment: subtle RMS breathing in the existing phone/card halo; do not move text. If the installed media-use extraction helper cannot be used, document the reason and omit reactive motion.
- Audio-coupled moments: typed fictional claim, confirmation tap, result-card reveal, final mark
- SFX selection guidance: consult the project's `.agents/skills/brag/assets/sfx/sfx-analysis.md`; choose a low-risk interface click and soft, warm impact at low levels.
- Exact SFX choice: match exact filenames and timestamps to the implemented motion; keep the mix sparse.
- Audio files: bundled music, selected SFX, icon, and any generated analysis data are local under `composition/assets/`.

## HyperFrames Instructions
- Use the current project-local `hyperframes`, `hyperframes-cli`, `hyperframes-registry`, and `media-use` skill references.
- Show the real product UI and its exact copy; use the supplied SV icon, not a redrawn mark.
- Use a seek-safe, paused timeline; keep all timed elements and audio within 20 seconds.
- Check before render, then inspect sampled frames and render locally.
- Keep all project assets local; do not publish or send the video anywhere.
- Audio source credit: Sascha Ende, ende.app, CC BY 4.0. Kenney SFX are CC0.



Registry search note: the local catalog could not fetch its registry manifest because raw.githubusercontent.com was unreachable. The composition uses native HTML/CSS and the source app's real mark and wording instead of installing a remote block.

