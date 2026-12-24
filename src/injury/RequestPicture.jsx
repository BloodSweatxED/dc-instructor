import { useState } from 'react';
import { redactPHI } from '../lib/phiRedact.js';
import { requestPicture } from '../lib/supabase.js';

// Asks for a picture we do not have. One tap sends the problem that was typed.
export default function RequestPicture({ text, send = requestPicture }) {
  const [topic, setTopic] = useState(text);
  const [note, setNote] = useState('');
  const [state, setState] = useState('ready'); // ready, sending, sent, failed

  const submit = async () => {
    setState('sending');
    // The problem goes in lower case, or one such as "Bell Palsy" is taken for a
    // name. The note keeps its capitals, so that real names are found.
    const clean = (s) => redactPHI(s.trim()).scrubbed;
    setState(await send({ topic: clean(topic.toLowerCase()).slice(0, 80), note: clean(note).slice(0, 300) }) ? 'sent' : 'failed');
  };
  if (state === 'sent') return <p role="status" className="text-sm text-cool">Request sent. Thank you.</p>;

  return (
    <div className="space-y-2">
      <label className="label-mono" htmlFor="request-topic">Request a picture</label>
      <input id="request-topic" className="field" value={topic} maxLength={80} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Shingles" />
      <input aria-label="Note" className="field" value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder="Anything it should show? (optional)" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="pill disabled:opacity-40" disabled={topic.trim().length < 3 || state === 'sending'} onClick={submit}>Request this picture</button>
        <span className="text-xs text-steel">Saved for the developer. Do not add patient information.</span>
      </div>
      {state === 'failed' && <p role="alert" className="text-xs text-warn">It did not send. Please try again later.</p>}
    </div>
  );
}
