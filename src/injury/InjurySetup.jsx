import { Suspense, lazy, useState } from 'react';
import AnkleSetup from './AnkleSetup.jsx';
import PregnancySetup from './PregnancySetup.jsx';
import RequestPicture from './RequestPicture.jsx';
import StoneSetup from './StoneSetup.jsx';
import TopicSetup from './TopicSetup.jsx';
import { reviewing } from '../lib/features.js';
import { GROUPS, catalog, findPictures } from './catalog.js';
import { guessKind } from './kinds.js';
import { useForReport } from './setup-parts.jsx';

// three.js is large, so it loads only when a patient view is opened.
const PatientView = lazy(() => import('./PatientView.jsx'));

const SETUPS = { ankle: AnkleSetup, stone: StoneSetup, pregnancy: PregnancySetup };
const ON_DEVICE = 'Read on this device only. It is not sent or saved.';
const LONG = 80; // longer than this is a pasted report, not a typed problem

const link = (href, text) => <a className="underline" href={href}>{text}</a>;
const BY = link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0');
const BY_SA = link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0');
const CODE = <> This app's {link('https://github.com/BloodSweatxED/dc-instructor', 'code')} is shared under {BY_SA}.</>;
const BODYPARTS = <>BodyParts3D, © The Database Center for Life Science, licensed under {link('https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en', 'CC Attribution-Share Alike 2.1 Japan')}</>;
const HUBMAP = <>3D anatomy adapted from the HuBMAP CCF 3D Reference Object Library, licensed under {BY}. We cropped, simplified, and recolored it.</>;
const CREDITS = {
  ankle: <>3D bones and skin adapted from {BODYPARTS}. The ligament is our drawing.</>,
  stone: <>{HUBMAP} The stone is our drawing.</>,
  pregnancy: <>{HUBMAP} The pregnancy is our drawing, and is not to scale.</>,
  hand: <>3D bones and skin adapted from {BODYPARTS}. We cropped, simplified, and recolored them. The break is our drawing.</>,
  skin: <>The skin is our drawing. It is not to scale.</>,
  topic: <>3D anatomy adapted from {BODYPARTS}, and from {link('https://github.com/Z-Anatomy/Models-of-human-anatomy', 'Z-Anatomy')} by way of {link('https://github.com/musi27/live-anatomy-atlas', 'Live Anatomy Atlas')}, licensed under {BY_SA}. Inner ear from {link('https://doi.org/10.1038/sdata.2018.297', 'OpenEar')}, {BY}. Surface of the brain from {link('https://brainder.org/research/brain-for-blender/', 'Brain for Blender')} by Anderson Winkler, {link('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0')}. We cropped, simplified, and recolored it. What is wrong with each part is our drawing.</>,
};

function Choices({ entries, onPick }) {
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {entries.map((e) => (
        <button key={e.id} type="button" className="pill" onClick={() => onPick(e.id)}>{e.name}{e.draft && <span className="ml-1.5 text-warn">draft</span>}</button>
      ))}
    </div>
  );
}

// `start` is a picture chosen elsewhere in the app: { id, text }. The rest are
// for the preview page.
export default function InjurySetup({ language, start, samples, review = reviewing(), getModel, getClip, stoneReader, sendRequest }) {
  const [text, setText] = useState(start?.text || '');
  const [picked, setPicked] = useState(null);
  const [seen, setSeen] = useState(null); // what is open: { kind, options }
  const [chosen, setChosen] = useForReport(text, start?.text === text ? start?.id : null);
  const list = catalog(review);
  const isReport = text.length > LONG;
  const kind = chosen || (isReport ? guessKind(text) || picked : null);
  const entry = list.find((e) => e.id === kind);
  const Setup = SETUPS[kind];
  const found = !isReport && text.trim() ? findPictures(text, list) : [];

  const pick = (id) => {
    setPicked(id);
    if (samples && samples[id] && !isReport) setText(samples[id]); // the preview brings its own reports
    else setChosen(id);
  };
  const leave = () => {
    setPicked(null);
    if (isReport) setText('');
    else setChosen(null);
  };

  return (
    <>
      <div className="space-y-5">
        <div>
          <label className="label-mono" htmlFor="imaging-report">What are you explaining?</label>
          <textarea
            id="imaging-report" value={text} onChange={(e) => setText(e.target.value)} rows={isReport ? 5 : 2}
            placeholder="Type a problem, or paste an X-ray, CT, or ultrasound report." className="mt-1.5 field resize-y"
          />
          <div className="mt-1.5 text-xs text-steel leading-snug">{kind === 'stone' ? 'Nothing is sent until you press the button below.' : ON_DEVICE}</div>
        </div>

        {entry && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-cool">{entry.name}{entry.draft && <span className="ml-2 text-sm text-warn">Draft, not approved</span>}</h3>
              <button type="button" className="text-btn" onClick={leave}>all pictures</button>
            </div>
            {Setup
              ? <Setup key={kind} report={isReport ? text : ''} onShow={(options) => setSeen({ kind, options, draft: entry.draft })} {...(kind === 'stone' && stoneReader)} />
              : <TopicSetup key={kind} topic={entry} onShow={(options) => setSeen({ kind, options, draft: entry.draft })} />}
            <p className="text-xs text-steel leading-snug">{CREDITS[kind] || CREDITS[entry.region] || CREDITS.topic}{CODE}</p>
          </>
        )}

        {!entry && found.length > 0 && <div><div className="label-mono">Pictures for this</div><Choices entries={found} onPick={pick} /></div>}
        {!entry && !found.length && (
          <>
            {text.trim() && <p role="status" className="text-sm text-cool">{isReport ? 'No picture reads this report. Pick one below.' : 'No picture for this yet. Request it, or pick one below.'}</p>}
            {text.trim() && !isReport && <RequestPicture key={text} text={text} send={sendRequest} />}
            {GROUPS.map(([id, name]) => {
              const entries = list.filter((e) => e.group === id);
              return entries.length > 0 && <div key={id}><div className="label-mono">{name}</div><Choices entries={entries} onPick={pick} /></div>;
            })}
            {(!text.trim() || isReport) && <RequestPicture text="" send={sendRequest} />}
          </>
        )}
      </div>
      {seen && (
        <Suspense fallback={null}>
          <PatientView {...seen} startLang={language === 'Spanish' ? 'es' : 'en'} getModel={getModel} getClip={getClip} onClose={() => setSeen(null)} />
        </Suspense>
      )}
    </>
  );
}
