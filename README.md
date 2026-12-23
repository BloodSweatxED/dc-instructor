# DC Instructor

Plain-language ED discharge instruction generator for clinicians. Writes in English at a chosen reading level (4th–10th grade or HL-1), then translates the clinician-reviewed text. Optionally generates a clean medical illustration, and auto-redacts PHI from any pasted ED note before it leaves the browser.

Built by [@BloodSweatxED](https://x.com/BloodSweatxED) — EM physician, clinician-developer.

## Stack
- React + Vite + Tailwind
- Netlify Functions (serverless API proxy — keys never reach the browser)
- Anthropic Claude (`claude-sonnet-5-5` for generation, `claude-haiku-4-5` for PHI verify)
- Stability AI for medical line-art
- Supabase for usage counter + ratings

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
2. In SQL editor, run `supabase/migrations/001_initial_schema.sql`.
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

## 3D injury view (prototype)

The **3D injury** tab opens a full-screen 3D ankle to hold up at the bedside. It covers one injury so far: an eversion injury with an inner ankle (deltoid ligament) sprain.

- `src/injury/report.js` reads a pasted X-ray report in the browser. Nothing is sent or stored. It finds the side, swelling, and any possible fracture or widened joint. A possible fracture holds the patient view until the clinician confirms, and "no broken bones" shows only when the report rules a fracture out.
- `src/injury/content.js` holds the patient words in English and Spanish. A test keeps the English at or below 6th grade. **Both still need clinical review, and the Spanish needs a qualified translator.**
- `public/voice/` holds the read-aloud recordings, one per line, made with the open Kokoro voice model (Apache 2.0). After changing any wording, run `scripts/record-voice.py`. A test fails if a line has no recording.
- `src/injury/scene.js` draws the model with three.js. It loads only when the view is opened.
- `scripts/build-ankle-model.py` rebuilds the model. The bones and skin come from BodyParts3D (CC BY-SA 2.1 Japan). Keep the credit line. See `public/models/README.md`.

## Complaint and note conflicts

When an ED note is provided, its final diagnosis drives the instructions, not the typed complaint. If the two look like different patients, the app shows an alert and disables copy and translate until the clinician confirms.

## Trial limits

- Hard wall at 1000 total generations OR 30 days past `LAUNCH_DATE`, whichever fires first.
- Banner at 800 generations.
- After cutoff, the app shows a contact card; no further API calls fire.

## Privacy
- ED note content is never written to the DB. Only `condition_input` (chief complaint) is stored, and only the first 200 chars.
- All Anthropic / Stability calls go through Netlify Functions; the browser bundle contains no third-party API keys.
