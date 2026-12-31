# DC Instructor

Plain-language ED discharge instruction generator for clinicians. Writes in English at a chosen reading level (4th–10th grade or HL-1), then translates the clinician-reviewed text. Optionally generates a clean medical illustration, and auto-redacts PHI from any pasted ED note before it leaves the browser.

Built by [@BloodSweatxED](https://x.com/BloodSweatxED) — EM physician, clinician-developer.

## Stack
- React + Vite + Tailwind
- Netlify Functions (serverless API proxy — keys never reach the browser)
- Anthropic Claude (`claude-sonnet-5-5` for generation, `claude-haiku-4-5` for PHI verify)
- Stability AI for medical line-art
- Supabase for usage counter
- Google Sheet for pass/fail checks

## Setup

```bash
git clone <repo> dc-instructor
cd dc-instructor
npm install
cp .env.example .env
# fill in env values
npx netlify dev   # runs Vite + Functions together
```

### Supabase
1. Create a Supabase project.
2. In SQL editor, run the files in `supabase/migrations/` in order.
3. Copy the project URL and anon key into `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
4. Copy the **service role key** (Settings → API) into `SUPABASE_SERVICE_ROLE_KEY` — server-side only, do **not** prefix with `VITE_`.

### Netlify deploy
1. Push to GitHub.
2. Connect the repo in Netlify (build cmd `npm run build`, publish `dist`).
3. Set env vars in Netlify dashboard:
   - `ANTHROPIC_API_KEY`
   - `STABILITY_API_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
   - `LAUNCH_DATE` (ISO date — drives the 30-day trial cutoff)
4. Point `dcinstructor.com` at the Netlify site.

## PHI redaction

Two layers, runs only when the optional ED note field has content:

1. **Client-side regex** (`src/lib/phiRedact.js`) — HIPAA Safe Harbor 18 identifiers (names, MRNs, dates, phone, address, SSN, age >89, email, URL). Replaces matches with typed tokens (`[NAME]`, `[MRN]`, …). Original strings never leave the browser.
2. **LLM verify** (`netlify/functions/redact-verify.js`) — fast Haiku pass on the already-scrubbed text catches contextual identifiers regex misses (employer, public role, rare condition, geography).

The `PHIRedactionBadge` shows what was removed; the verified state is shown once the second pass returns.

## Languages

Instructions are always written in English first. The clinician reviews and edits that version, then translates it. Both stay on screen side by side, and the translation is locked if the English changes afterward.

`src/lib/languages.js` controls which languages are live. Move one from `pending` to `live` only after a qualified translator approves sample instructions. The server rejects any language that isn't live.

## 3D pictures (prototype)

The **3D pictures** tab opens a full-screen 3D picture to hold up at the bedside. There are 36: 14 medical, 14 bones and joints, and 8 surgical. When a typed complaint has a picture, a **Show picture** button appears under it.

Most need no report. The clinician picks what applies (side, tests that looked normal, treatment), and the words follow. Three can also read a report:

| Picture | Report it reads | Where the report is read |
|---|---|---|
| Inner ankle (deltoid ligament) sprain | Ankle X-ray | On the device |
| Kidney stone | CT | Sent to Claude after identifiers are removed |
| Pregnancy of unknown location | Pelvic ultrasound | On the device |

**What is released.** The 3D pictures tab is on for everyone, and shows only the approved pictures. The illustration tab is still in testing and hidden. Add `?review=1` to the address to see it and the draft pictures. To release or hide a tab, set it to `true` or `false` in `src/lib/features.js`.

**Picture style.** Each picture can be shown two ways, and a switch on the patient's screen changes between them. **Painted** looks like a plate in an anatomy book: solid skin with a window cut in it, ink lines, and paper. **3D** is the see-through body on a dark screen. Painted comes first, and the device remembers the last choice. Both use the same models, steps, and words. A device that cannot paint shows 3D with no switch. A slow device paints with fewer pixels.

**Approving a picture.** A picture stays hidden until its id is in `src/injury/approved.js`. To see the drafts, add `?review=1` to the address. They are marked as drafts, on the patient's screen too. `node scripts/review-sheet.mjs sheet.html` writes every line, English beside Spanish, with its sources, for the clinician and the translator.

**Asking for a picture.** If nothing matches, the user can request it. The problem and an optional note are saved to the `picture_requests` table. Dates and record numbers are removed from both, and likely names from the note. The app can add a request but cannot read, change, or delete one. To see what people want most, run the query at the top of `supabase/migrations/003_picture_requests.sql`.

**What holds the patient view.** Some findings do not fit the three report pictures, such as a possible fracture, a pregnancy that may have been seen, or an emergency on the CT. The app quotes them and waits for the clinician to press "I checked, continue." In the other pictures, a choice that changes the message, such as the side, has no default.

**What the pictures never say.** "No broken bones" shows only when the clinician says the X-ray was clear. "No signs of a heart attack today" shows only when both the ECG and the troponin are ticked. Tests keep both true.

**How the CT reader is kept honest.** `netlify/functions/read-report.js` asks Claude for a fixed list of findings, each with an exact quote. `src/injury/stone-report.js` then checks every one in the browser. A finding whose quote is not in the report is dropped. A size or side that is not in the quote is left blank. Findings other than the stone are shown to the clinician only. If the second identifier check does not finish, the report is not sent to the reader. Each read counts toward the 1000 generation cap, and nothing from the report is saved.

**Files in `src/injury/`**

- `topics/` holds 33 pictures, one object each: the words, the choices, the 3D parts, the sources, and what typed text it matches. `topics/common.js` holds the lines they share. `body-scene.js` and `skin-scene.js` draw them.
- `*-words.js` holds the words for the three report pictures, and `*-report.js` reads their reports.
- `*-scene.js` draws with three.js, on top of the shared `stage.js`. It loads only when a picture is opened.
- `paint.js` turns a scene into a painting. `paint-looks.js` says how each body part is painted and where the skin opens for each picture. `airway.js` and `ligament.js` draw the cut air tube and the ankle straps.
- `catalog.js` lists every picture and finds the ones that match typed text.
- `*Setup.jsx` is the clinician's side, and `PatientView.jsx` is the patient's.
- `public/voice/` holds the read-aloud recordings, one per line, made with the open Kokoro voice model (Apache 2.0). After changing any wording, run `scripts/record-voice.py`. A test fails if a line has no recording.
- `scripts/build-*-model*.py` rebuild the 3D models. Keep the credit lines in the app. See `public/models/README.md`.

A test keeps the English at or below 6th grade. **A picture's wording is reviewed by the clinician before its id goes in `approved.js`. The Spanish still needs a qualified translator.**

## Additional instructions

What the clinician types is added to the end of the English word for word, under its own heading. The AI sees a redacted copy only so the rest agrees with it.

## Complaint and note conflicts

When an ED note is provided, its final diagnosis drives the instructions, not the typed complaint. If the two look like different patients, the app shows an alert and disables copy and translate until the clinician confirms.

## Pass/fail checks

After the 1st, 6th, 11th (and so on) set of instructions, the app asks "Safe to give as written?" A fail needs at least one reason from `src/lib/checks.js`; the comment is optional and redacted before it leaves the browser. Each check becomes one row in a private Google Sheet. The question only appears once the Sheet is connected. Setup: `sheets/README.md`.

These replaced star ratings. The `ratings` table in Supabase is the v1 record and gets no new rows.

## Trial limits

- Hard wall at 1000 total generations OR 30 days past `LAUNCH_DATE`, whichever fires first.
- Banner at 800 generations.
- After cutoff, the app shows a contact card; no further API calls fire.

## Privacy
- ED note content is never written to the DB. Only `condition_input` (chief complaint) is stored, and only the first 200 chars.
- A picture request stores the problem and the optional note. Dates and record numbers are removed from both, and likely names from the note.
- All Anthropic / Stability calls go through Netlify Functions; the browser bundle contains no third-party API keys.

## License

The code and the text of this app are © BloodSweatxED, shared under the [Creative Commons Attribution-ShareAlike 4.0 International License](https://creativecommons.org/licenses/by-sa/4.0/) (full text in `LICENSE`). You may use and change them, also commercially, if you credit BloodSweatxED, link to the license, say what you changed, and share your version under the same license. They come with no warranty.

This does not cover:

- The names BloodSweatxED and DC Instructor, and the background photo (`public/bronx-night.jpg`). Those are not licensed for reuse.
- The 3D models in `public/models/`. Each keeps the license and credit listed in `public/models/README.md`.
- The text in `knowledge/` that is quoted from MedlinePlus, from the National Library of Medicine. Saved versions of this repo from before January 2027 also hold quotes from the A.D.A.M. Medical Encyclopedia, which are copyrighted by A.D.A.M. and not ours to share.
- The Bungee font and the npm packages, which have their own licenses.

This is a teaching aid for clinicians, not medical advice. Anyone who reuses it is responsible for their own clinical review.
