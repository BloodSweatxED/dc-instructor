import { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import InputPanel from './components/InputPanel.jsx';
import OutputPanel from './components/OutputPanel.jsx';
import CheckModal from './components/CheckModal.jsx';
import { generateInstructions, translateInstructions, generateImage } from './lib/api.js';
import { redactPHI } from './lib/phiRedact.js';
import { scrub } from './lib/scrub.js';
import { recordGeneration, shouldShowRating } from './lib/ratingCadence.js';
import { getGenerationCount } from './lib/supabase.js';

// Specific identifiers only. Name, date, and phone patterns would also match
// ordinary content such as follow-up dates and clinic phone numbers.
const BLOCKED_IN_TRANSLATION = ['SSN', 'MRN', 'DOB', 'EMAIL'];

const readingLevelLabel = (level) => (level === 'HL-1' ? 'HL-1 (Health Literacy Level 1)' : `${level} Grade`);

export default function App() {
  const [condition, setCondition] = useState('');
  const [edNote, setEdNote] = useState('');
  const [extra, setExtra] = useState('');
  const [level, setLevel] = useState('6th');
  const [language, setLanguage] = useState('English');
  const [imageOn, setImageOn] = useState(false);
  const [imagePrompt, setImagePrompt] = useState('');

  const [instructions, setInstructions] = useState('');
  const [generation, setGeneration] = useState(null); // { id, readingLevel } of the text on screen
  const [conflict, setConflict] = useState(null); // complaint and note don't match
  const [incomplete, setIncomplete] = useState(false);
  const [translation, setTranslation] = useState(null); // { language, source, text, busy }
  const [image, setImage] = useState(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [count, setCount] = useState(null);
  const [warning, setWarning] = useState(null);
  const [blocked, setBlocked] = useState(null);
  const [error, setError] = useState(null);

  const [checkId, setCheckId] = useState(null); // generation the pass/fail check is about
  const checkTimer = useRef(null);
  const [redactionMeta, setRedactionMeta] = useState(null);

  useEffect(() => { getGenerationCount().then(setCount); }, []);

  const onGenerate = async () => {
    setError(null);
    setInstructions('');
    setTranslation(null);
    setConflict(null);
    setIncomplete(false);
    setGeneration(null);
    setImage(null);
    // A check must never outlive the instructions it asks about.
    clearTimeout(checkTimer.current);
    setCheckId(null);
    setBusy(true);

    try {
      setRedactionMeta(edNote.trim() || extra.trim() ? { redactions: [], verifying: true, verified: false } : null);
      const [note, instr] = await Promise.all([scrub(edNote), scrub(extra)]);
      if (edNote.trim() || extra.trim()) {
        setRedactionMeta({
          redactions: [...note.redactions, ...instr.redactions],
          verifying: false,
          verified: note.verified && instr.verified,
        });
      }

      setStreaming(true);
      const meta = await generateInstructions(
        {
          condition,
          edNoteScrubbed: note.scrubbed,
          extraInstructions: instr.scrubbed,
          readingLevel: readingLevelLabel(level),
          hasImage: imageOn,
        },
        {
          onChunk: (chunk) => setInstructions((prev) => prev + chunk),
          onFlag: setConflict,
        },
      );
      setStreaming(false);
      // The clinician's own words, exactly as typed. The AI never rewrites them.
      if (extra.trim()) setInstructions((prev) => `${prev.trimEnd()}\n\nADDITIONAL INSTRUCTIONS:\n${extra.trim()}`);
      setGeneration({ id: meta.generation_id || null, readingLevel: readingLevelLabel(level) });
      if (!meta.complete) {
        setIncomplete(true);
        setError('The instructions were cut off before the end. Generate them again before using them.');
      }

      if (meta.warning === 'approaching_limit') setWarning('approaching_limit');
      if (typeof meta.count === 'number') setCount(meta.count + 1);

      if (imageOn && imagePrompt.trim()) {
        setImageBusy(true);
        try {
          const img = await generateImage(imagePrompt);
          setImage(img.image);
        } catch (e) {
          // Non-fatal — instruction text already rendered
        } finally {
          setImageBusy(false);
        }
      }

      const n = recordGeneration();
      if (shouldShowRating(n) && meta.generation_id && meta.complete && meta.checks) {
        checkTimer.current = setTimeout(() => setCheckId(meta.generation_id), 8000);
      }
    } catch (e) {
      setStreaming(false);
      if (e.status === 429) {
        setBlocked(e.payload?.reason === 'expired' ? 'expired' : 'limit');
      } else {
        setError(e.message || 'Generation failed');
      }
    } finally {
      setBusy(false);
    }
  };

  const onTranslate = async () => {
    setError(null);
    // The English is editable, so an identifier could have been typed in.
    const typed = redactPHI(instructions).redactions.filter((r) => BLOCKED_IN_TRANSLATION.includes(r.type));
    if (typed.length) {
      setError(`Remove patient identifiers (${[...new Set(typed.map((r) => r.type))].join(', ')}) from the English before translating.`);
      return;
    }

    setTranslation({ language, source: instructions, text: '', busy: true });
    const patch = (fn) => setTranslation((t) => (t ? { ...t, ...fn(t) } : t));
    try {
      const meta = await translateInstructions(
        {
          text: instructions,
          language,
          readingLevel: generation?.readingLevel,
          generationId: generation?.id,
        },
        { onChunk: (chunk) => patch((t) => ({ text: t.text + chunk })) },
      );
      if (!meta.complete) throw new Error('The translation was cut off before the end. Please try again.');
      patch(() => ({ busy: false }));
    } catch (e) {
      // Never leave a partial translation on screen where it could be copied.
      setTranslation(null);
      if (e.status === 429) setBlocked('limit');
      else setError(e.message || 'Translation failed');
    }
  };

  return (
    <div className="min-h-screen">
      <div className="backdrop" aria-hidden="true"><img src="/bronx-night.jpg" alt="" /></div>
      <div className="relative z-10 w-full max-w-[1800px] mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 py-6 sm:py-10">
        <Header count={count} />

        {blocked && (
          <div className="mb-4 panel p-5 text-center">
            <div className="font-mono text-warn text-sm mb-2">
              Generation limit reached.
            </div>
            <div className="text-steel text-sm">
              Email <span className="text-blush">drinstructor@dcinstructor.com</span> for continued access.
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-md border border-red-500/40 bg-[#421a24] text-red-100 text-sm">
            {error}
          </div>
        )}

        <main className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6 lg:gap-8 items-start">
          <InputPanel
            condition={condition} setCondition={setCondition}
            edNote={edNote} setEdNote={setEdNote}
            extra={extra} setExtra={setExtra}
            level={level} setLevel={setLevel}
            language={language} setLanguage={setLanguage}
            imageOn={imageOn} setImageOn={setImageOn}
            imagePrompt={imagePrompt} setImagePrompt={setImagePrompt}
            onGenerate={onGenerate}
            busy={busy}
            translating={!!translation?.busy}
            redactionMeta={redactionMeta}
          />
          <OutputPanel
            condition={condition}
            instructions={instructions}
            setInstructions={setInstructions}
            image={image}
            imageBusy={imageBusy}
            streaming={streaming}
            language={language}
            translation={translation}
            setTranslation={setTranslation}
            onTranslate={onTranslate}
            conflict={conflict}
            onClearConflict={() => setConflict(null)}
            locked={busy || incomplete || !!conflict}
          />
        </main>

        <footer className="mt-10 mx-auto w-fit max-w-full rounded-full bg-bg/80 px-5 py-2 text-center text-[11px] font-mono text-steel space-y-1">
          <div>Built by @BloodSweatxED — EM physician, clinician-developer</div>
          <div>Anonymous usage data may be used for quality improvement research.</div>
        </footer>
      </div>

      {checkId && (
        <CheckModal
          key={checkId}
          generationId={checkId}
          translated={!!translation && !translation.busy}
          onClose={() => setCheckId(null)}
        />
      )}
    </div>
  );
}
