import { useState } from 'react';

export const SIDE_OPTIONS = [['right', 'Right'], ['left', 'Left']];

// A choice tied to the pasted report. It lapses when the report changes, so a
// check done for one patient can never carry over to the next.
export function useForReport(report, initial = null) {
  const [kept, setKept] = useState({ report, value: initial });
  return [kept.report === report ? kept.value : initial, (value) => setKept({ report, value })];
}

// Holds the patient view until the clinician has looked. `alerts`: [{ text, quote }]
export function HoldBox({ alerts, onClear }) {
  return (
    <div role="alert" className="p-3 rounded-md border-2 border-red-400 bg-[#421a24] text-white text-sm">
      {alerts.map((a) => (
        <div key={a.text + (a.quote || '')} className="mb-2">
          <div className="font-semibold">{a.text}</div>
          {a.quote && <div className="mt-0.5">"{a.quote}"</div>}
        </div>
      ))}
      <button type="button" onClick={onClear} className="pill">I checked, continue</button>
    </div>
  );
}

export function Found({ rows }) {
  return (
    <dl className="grid grid-cols-3 gap-3 text-sm">
      {rows.map(([k, v]) => <div key={k}><dt className="label-mono">{k}</dt><dd className="mt-1 text-cool">{v}</dd></div>)}
    </dl>
  );
}

export function Diagnosis({ title, children }) {
  return (
    <div>
      <div className="label-mono">Pictures for</div>
      <div className="mt-1 text-sm text-cool">{title}</div>
      <div className="mt-1 text-xs text-steel leading-snug">{children}</div>
    </div>
  );
}

export function ShowButton({ onClick, disabled, missing }) {
  return (
    <>
      <button type="button" className="btn-primary" disabled={disabled || !!missing} onClick={onClick}>Show the patient</button>
      {missing && <div className="text-xs text-steel">{missing}</div>}
    </>
  );
}
