import { useState } from 'react';
import { submitCheck } from '../lib/api.js';
import { CHECK_REASONS, MAX_COMMENT } from '../lib/checks.js';
import { scrub } from '../lib/scrub.js';

export default function CheckModal({ generationId, translated, onClose }) {
  const [result, setResult] = useState(null);
  const [reasons, setReasons] = useState([]);
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('idle'); // idle | saving | saved
  const [error, setError] = useState(null);

  const choices = CHECK_REASONS.filter((r) => r !== 'Translation' || translated);
  const ready = result === 'Pass' || (result === 'Fail' && reasons.length > 0);
  const locked = status !== 'idle';

  const toggle = (r) => setReasons((prev) => (prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]));

  const submit = async () => {
    setStatus('saving');
    setError(null);
    try {
      const note = result === 'Fail' ? await scrub(comment) : { scrubbed: '', verified: true };
      if (!note.verified) {
        setStatus('idle');
        setError('Could not check your comment for patient details. Try again, or clear it and submit.');
        return;
      }
      await submitCheck({
        generationId,
        result,
        reasons: result === 'Fail' ? reasons : [],
        comment: note.scrubbed.slice(0, MAX_COMMENT),
      });
      setStatus('saved');
      setTimeout(onClose, 1200);
    } catch {
      setStatus('idle');
      setError('Not saved. Please try again.');
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-4 sm:left-auto sm:right-4 sm:max-w-sm">
      <div role="dialog" aria-labelledby="check-title" className="panel !bg-panel p-4 shadow-2xl max-h-[80vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div id="check-title" className="text-sm font-semibold">Safe to give as written?</div>
            <div className="mt-0.5 text-xs text-steel">If it needed edits, choose Fail.</div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-steel hover:text-cool px-1">×</button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {['Pass', 'Fail'].map((r) => (
            <button
              key={r}
              type="button"
              disabled={locked}
              aria-pressed={result === r}
              onClick={() => setResult(r)}
              className={`pill py-2.5 text-sm ${result === r ? 'pill-active' : ''}`}
            >{r}</button>
          ))}
        </div>

        {result === 'Fail' && (
          <fieldset disabled={locked} className="mt-4">
            <legend className="text-xs text-steel">What was wrong? Tap all that apply.</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {choices.map((r) => (
                <button
                  key={r}
                  type="button"
                  aria-pressed={reasons.includes(r)}
                  onClick={() => toggle(r)}
                  className={`pill ${reasons.includes(r) ? 'pill-active' : ''}`}
                >{r}</button>
              ))}
            </div>
            <textarea
              aria-label="Comment (optional)"
              rows={2}
              maxLength={MAX_COMMENT}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Comment (optional). No patient details."
              className="mt-3 field"
            />
          </fieldset>
        )}

        {error && <div role="alert" className="mt-3 text-xs text-red-100 bg-[#421a24] border border-red-400 rounded-md px-3 py-2">{error}</div>}

        <div className="mt-3 flex items-center justify-between">
          <button type="button" onClick={onClose} className="text-btn">Skip</button>
          <button
            type="button"
            onClick={submit}
            disabled={!ready || locked}
            className="text-xs font-mono px-4 py-2 rounded-md bg-accent text-white disabled:opacity-40"
          >{{ idle: 'Submit', saving: 'Saving...', saved: 'Saved ✓' }[status]}</button>
        </div>
      </div>
    </div>
  );
}
