import { Suspense, lazy, useState } from 'react';
import AnkleSetup from './AnkleSetup.jsx';
import Pills from './Pills.jsx';
import PregnancySetup from './PregnancySetup.jsx';
import StoneSetup from './StoneSetup.jsx';
import { guessKind } from './kinds.js';
import { useForReport } from './setup-parts.jsx';

// three.js is large, so it loads only when a patient view is opened.
const PatientView = lazy(() => import('./PatientView.jsx'));

const KINDS = [['ankle', 'Ankle sprain'], ['stone', 'Kidney stone'], ['pregnancy', 'Pregnancy, location unknown']];
const SETUPS = { ankle: AnkleSetup, stone: StoneSetup, pregnancy: PregnancySetup };
const ON_DEVICE = 'Read on this device only. It is not sent or saved.';
const PRIVACY = { ankle: ON_DEVICE, pregnancy: ON_DEVICE, stone: 'Nothing is sent until you press the button below.' };

const link = (href, text) => <a className="underline" href={href}>{text}</a>;
const HUBMAP = <>3D anatomy adapted from the HuBMAP CCF 3D Reference Object Library, licensed under {link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. We cropped, simplified, and recolored it.</>;
const CREDITS = {
  ankle: <>3D bones and skin adapted from BodyParts3D, © The Database Center for Life Science, licensed under {link('https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en', 'CC Attribution-Share Alike 2.1 Japan')}. The ligament is our drawing.</>,
  stone: <>{HUBMAP} The stone is our drawing.</>,
  pregnancy: <>{HUBMAP} The pregnancy is our drawing, and is not to scale.</>,
};

// `samples`, `getModel`, `getClip`, and `stoneReader` are for the preview page.
export default function InjurySetup({ language, samples, getModel, getClip, stoneReader }) {
  const [report, setReport] = useState(samples?.ankle || '');
  const [picked, setPicked] = useState('ankle');
  const [seen, setSeen] = useState(null); // what is open: { kind, options }
  const [chosen, setChosen] = useForReport(report); // picked by hand for this report
  const kind = chosen || guessKind(report) || picked;
  const Setup = SETUPS[kind];

  const pick = (next) => {
    setPicked(next);
    // In the preview, a new picture brings its own sample report.
    if (samples && Object.values(samples).includes(report)) setReport(samples[next]);
    else setChosen(next);
  };

  return (
    <>
      <div className="space-y-5">
        <div>
          <label className="label-mono" htmlFor="imaging-report">X-ray, CT, or ultrasound report</label>
          <textarea
            id="imaging-report" value={report} onChange={(e) => setReport(e.target.value)} rows={5}
            placeholder="Paste the report (optional)." className="mt-1.5 field resize-y"
          />
          <div className="mt-1.5 text-xs text-steel leading-snug">{PRIVACY[kind]}</div>
        </div>
        <Pills label="Explain" value={kind} onChange={pick} options={KINDS} />
        <Setup key={kind} report={report} onShow={(options) => setSeen({ kind, options })} {...(kind === 'stone' && stoneReader)} />
        <p className="text-xs text-steel leading-snug">{CREDITS[kind]}</p>
      </div>
      {seen && (
        <Suspense fallback={null}>
          <PatientView {...seen} startLang={language === 'Spanish' ? 'es' : 'en'} getModel={getModel} getClip={getClip} onClose={() => setSeen(null)} />
        </Suspense>
      )}
    </>
  );
}
