import { Suspense, lazy, useState } from 'react';
import { shows } from '../lib/features.js';
import Contained from './Contained.jsx';

const InjurySetup = lazy(() => import('../injury/InjurySetup.jsx'));
const ShowPicture = lazy(() => import('../injury/ShowPicture.jsx'));

function TextPane({ title, value, onChange, readOnly, placeholder, canCopy }) {
  const [copied, setCopied] = useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="label-mono">{title}</span>
        <button
          type="button"
          onClick={onCopy}
          disabled={!canCopy}
          aria-label={`Copy ${title}`}
          className="text-btn"
        >
          {copied ? 'copied ✓' : 'copy'}
        </button>
      </div>
      <textarea
        aria-label={`${title} instructions`}
        dir="auto"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        readOnly={readOnly}
        placeholder={placeholder}
        rows={18}
        className={`w-full min-h-[420px] lg:min-h-[600px] ${value ? 'bg-bg' : 'bg-bg/40'} border border-hairline rounded-xl px-3 py-3 text-sm placeholder:text-cool leading-relaxed font-sans focus:outline-none focus:border-blush resize-y whitespace-pre-wrap`}
      />
    </div>
  );
}

export default function OutputPanel({
  instructions, setInstructions, image, imageBusy, streaming,
  language, translation, setTranslation, onTranslate,
  conflict, onClearConflict, locked, condition,
}) {
  const [tab, setTab] = useState('preview');
  const [picture, setPicture] = useState(null); // picked from the complaint: { id, text }
  const stale = translation && !translation.busy && translation.source !== instructions;
  const wantsTranslation = language !== 'English';
  const upToDate = translation && !stale && translation.language === language;

  const onDownload = () => {
    if (!image) return;
    const a = document.createElement('a');
    a.href = image;
    a.download = 'dc-instructor-illustration.png';
    a.click();
  };

  return (
    <div className={`panel p-5 ${instructions || streaming || tab !== 'preview' ? '' : 'panel-clear'}`}>
      {(shows('pictures') || shows('illustration')) && <div className="flex items-center justify-between mb-3">
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setTab('preview')}
            className={`pill ${tab === 'preview' ? 'pill-active' : ''}`}
          >Preview & Edit</button>
          {shows('illustration') && <button
            type="button"
            onClick={() => setTab('image')}
            className={`pill ${tab === 'image' ? 'pill-active' : ''}`}
          >Illustration</button>}
          {shows('pictures') && <button
            type="button"
            onClick={() => { setPicture(null); setTab('injury'); }}
            className={`pill ${tab === 'injury' ? 'pill-active' : ''}`}
          >3D pictures</button>}
        </div>
        {tab === 'image' && image && (
          <button
            type="button"
            onClick={onDownload}
            className="text-btn"
          >download</button>
        )}
      </div>}

      {shows('pictures') && tab !== 'injury' && condition.trim() && (
        <Contained>
          <Suspense fallback={null}>
            <ShowPicture condition={condition} onPick={(p) => { setPicture(p); setTab('injury'); }} />
          </Suspense>
        </Contained>
      )}

      {tab === 'preview' && (
        <>
          {instructions && (
            <div className="mb-2 px-2 py-1.5 rounded-md border border-warn/30 bg-warn/10 text-warn text-[11px] font-mono">
              ⚠ Review before giving to patient — verify medications, doses, and follow-up instructions.
            </div>
          )}
          {conflict && (
            <div role="alert" className="mb-3 p-3 rounded-md border border-2 border-red-400 bg-[#421a24] text-white text-sm">
              <div className="font-semibold">Check that the complaint and note belong to the same patient.</div>
              <div className="mt-1">{conflict}</div>
              <button type="button" onClick={onClearConflict} disabled={streaming} className="pill mt-2 disabled:opacity-40">
                I checked, continue
              </button>
            </div>
          )}

          {instructions && wantsTranslation && (
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onTranslate}
                disabled={locked || translation?.busy || upToDate}
                className="px-4 py-2 bg-accent text-white font-mono text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {translation?.busy ? 'Translating…' : `${stale ? 'Update' : 'Translate to'} ${language}`}
              </button>
              <span className="text-[11px] text-steel">Review and edit the English first. Don't add patient names.</span>
            </div>
          )}

          {stale && (
            <div role="status" className="mb-3 px-2 py-1.5 rounded-md border border-warn/30 bg-warn/10 text-warn text-xs">
              The English changed after this was translated. Update the {translation.language} before using it.
            </div>
          )}

          <div className={`grid gap-4 ${translation ? 'xl:grid-cols-2' : ''}`}>
            <TextPane
              title="English"
              value={instructions}
              onChange={setInstructions}
              readOnly={streaming}
              placeholder={streaming ? '…' : 'Generated instructions will appear here.'}
              canCopy={!!instructions && !locked}
            />
            {translation && (
              <TextPane
                title={translation.language}
                value={translation.text}
                onChange={(text) => setTranslation((t) => ({ ...t, text }))}
                readOnly={translation.busy}
                placeholder="…"
                canCopy={!translation.busy && !stale && !locked}
              />
            )}
          </div>
        </>
      )}

      {tab === 'injury' && (
        <Contained fallback={<p role="alert" className="text-sm text-warn">The pictures could not load. Copy any work you want to keep, then reload the page.</p>}>
          <Suspense fallback={<p className="text-sm text-steel">Loading…</p>}>
            <InjurySetup key={picture && `${picture.id} ${picture.text}`} language={language} start={picture} />
          </Suspense>
        </Contained>
      )}

      {tab === 'image' && (
        <div className="aspect-square w-full bg-bg/60 border border-hairline rounded-lg flex items-center justify-center overflow-hidden">
          {imageBusy && <span className="font-mono text-xs text-steel">rendering…</span>}
          {!imageBusy && image && <img src={image} alt="Medical illustration" className="w-full h-full object-contain" />}
          {!imageBusy && !image && <span className="font-mono text-xs text-steel">No illustration yet.</span>}
        </div>
      )}
    </div>
  );
}
