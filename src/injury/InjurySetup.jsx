import { Suspense, lazy, useMemo, useState } from 'react';
import { readReport } from './report.js';

// three.js is large, so it loads only when a patient view is opened.
const PatientView = lazy(() => import('./PatientView.jsx'));

const ALERTS = {
  bone: 'The report may describe a bone injury. These pictures show a sprain only.',
  joint: 'The report may describe an unstable or widened joint. These pictures show a sprain only.',
  region: 'The report does not mention an ankle.',
  side: 'The report names both sides. Choose the injured side below.',
  swelling: 'The report puts the swelling on the outer side. These pictures show the inner side.',
};
const BONES = { clear: 'No fracture reported', check: 'Needs your review', unknown: 'Fracture not mentioned' };
const SWELLING = { inner: 'Inner side', outer: 'Outer side', both: 'Both sides', general: 'Present, side not stated' };
const SIDES = { right: 'Right', left: 'Left', both: 'Both named' };

function Pills({ label, options, value, onChange, note }) {
  return (
    <div role="group" aria-label={label}>
      <div className="label-mono">{label}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map(([id, name]) => (
          <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`pill ${value === id ? 'pill-active' : ''}`}>
            {name}
          </button>
        ))}
      </div>
      {note && <div className="mt-1.5 text-xs text-steel leading-snug">{note}</div>}
    </div>
  );
}

export default function InjurySetup({ language, sample = '', getModel, getClip }) {
  const [report, setReport] = useState(sample);
  const [picked, setPicked] = useState(null); // side chosen by hand
  const [severity, setSeverity] = useState('off');
  const [weight, setWeight] = useState('asTolerated');
  const [checked, setChecked] = useState(''); // the report text the clinician cleared
  const [open, setOpen] = useState(false);

  const found = useMemo(() => readReport(report), [report]);
  const side = picked || (found?.side === 'both' ? null : found?.side) || null;
  // Picking the side answers that alert. The others need a deliberate click.
  const alerts = (found?.alerts || []).filter((a) => !(a.type === 'side' && picked));
  const held = alerts.length > 0 && checked !== report;
  const mismatch = picked && ['right', 'left'].includes(found?.side) && found.side !== picked;

  return (
    <>
    <div className="space-y-5">
      <div>
        <label className="label-mono" htmlFor="xray-report">X-ray report</label>
        <textarea
          id="xray-report"
          value={report}
          onChange={(e) => { setReport(e.target.value); setPicked(null); }}
          rows={5}
          placeholder="Paste the ankle X-ray report (optional)."
          className="mt-1.5 field resize-y"
        />
        <div className="mt-1.5 text-xs text-steel leading-snug">Read on this device only. It is not sent or saved.</div>
      </div>

      {found && (
        <dl className="grid grid-cols-3 gap-3 text-sm">
          {[['Side', SIDES[found.side] || 'Not stated'], ['Bones', BONES[found.bones]], ['Swelling', SWELLING[found.swelling] || 'Not reported']].map(([k, v]) => (
            <div key={k}><dt className="label-mono">{k}</dt><dd className="mt-1 text-cool">{v}</dd></div>
          ))}
        </dl>
      )}

      {held && (
        <div role="alert" className="p-3 rounded-md border-2 border-red-400 bg-[#421a24] text-white text-sm">
          {alerts.map((a) => (
            <div key={a.type} className="mb-2">
              <div className="font-semibold">{ALERTS[a.type]}</div>
              {a.quote && <div className="mt-0.5">"{a.quote}"</div>}
            </div>
          ))}
          <button type="button" onClick={() => setChecked(report)} className="pill">I checked, continue</button>
        </div>
      )}

      <div>
        <div className="label-mono">Injury</div>
        <div className="mt-1 text-sm text-cool">Eversion injury: inner ankle sprain (deltoid ligament)</div>
        <div className="mt-1 text-xs text-steel leading-snug">
          X-rays do not show ligaments, so this is your diagnosis, not the report's. Isolated deltoid sprains are uncommon. Check the proximal fibula and syndesmosis.
        </div>
      </div>

      <Pills label="Side" value={side} onChange={setPicked} options={[['right', 'Right'], ['left', 'Left']]} />
      {mismatch && <div role="status" className="text-warn text-xs">The report says {found.side}. You picked {picked}.</div>}
      <Pills
        label="Show how bad the tear is" value={severity} onChange={setSeverity}
        options={[['off', 'No'], ['mild', 'Mild'], ['moderate', 'Moderate'], ['severe', 'Severe']]}
      />
      <Pills
        label="Weight bearing" value={weight} onChange={setWeight}
        options={[['asTolerated', 'As tolerated'], ['none', 'None yet']]}
      />

      <button type="button" className="btn-primary" disabled={!side || held} onClick={() => setOpen(true)}>Show the patient</button>
      {!side && <div className="text-xs text-steel">Choose a side first.</div>}

      <p className="text-xs text-steel leading-snug">
        3D bones and skin adapted from BodyParts3D, © The Database Center for Life Science, licensed under{' '}
        <a className="underline" href="https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en">CC Attribution-Share Alike 2.1 Japan</a>. The ligament is our drawing.
      </p>
    </div>
    {open && (
      <Suspense fallback={null}>
        <PatientView
          side={side} severity={severity} weight={weight} bonesClear={found?.bones === 'clear'}
          startLang={language === 'Spanish' ? 'es' : 'en'} getModel={getModel} getClip={getClip} onClose={() => setOpen(false)}
        />
      </Suspense>
    )}
    </>
  );
}
