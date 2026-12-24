import { useMemo, useState } from 'react';
import { readCT } from '../lib/api.js';
import { URINARY_WORDS } from '../lib/phiRedact.js';
import { scrub } from '../lib/scrub.js';
import Pills from './Pills.jsx';
import { checkReading, findEmergencies } from './stone-report.js';
import { Diagnosis, HoldBox, SIDE_OPTIONS, ShowButton, useForReport } from './setup-parts.jsx';

const WHERE = [
  ['kidney_upper', 'Kidney, upper'], ['kidney_mid', 'Kidney, middle'], ['kidney_lower', 'Kidney, lower'], ['kidney_pelvis', 'Renal pelvis'],
  ['upj', 'UPJ'], ['upper_ureter', 'Upper ureter'], ['mid_ureter', 'Mid ureter'], ['lower_ureter', 'Lower ureter'], ['uvj', 'UVJ'], ['bladder', 'Bladder'],
];
const NAMES = Object.fromEntries(WHERE);
const NONE = { side: null, where: null, size: null, backedUp: false };
const MAX_MM = 40;

// Removes identifiers, asks the AI reader, then checks its answer.
async function readSafely(report) {
  const { scrubbed, verified } = await scrub(report, { keep: URINARY_WORDS });
  if (!verified) throw new Error('unverified');
  return checkReading(await readCT(scrubbed), scrubbed);
}

const READ_NOTE = 'Names and dates are removed, then the report is sent to Claude to read. It is not saved. Each read counts as one generation.';

const describe = (s) => [s.size && `${s.size} mm`, s.side || 'side not clear', NAMES[s.where] || 'place not clear'].filter(Boolean).join(', ');

export default function StoneSetup({ report, onShow, read = readSafely, readNote = READ_NOTE }) {
  const [result, setResult] = useForReport(report); // { busy } | { failed } | what checkReading returns
  const [stone, setStone] = useForReport(report, NONE);
  const [checked, setChecked] = useForReport(report, false);
  const [relax, setRelax] = useState(false);
  const set = (change) => setStone({ ...stone, ...change });

  const alerts = useMemo(() => {
    const local = findEmergencies(report).map((quote) => ({ text: 'The report may describe an emergency.', quote }));
    const plain = (quote) => quote.replace(/[.;\s]+$/, '');
    const urgent = (result?.others || []).filter((o) => o.urgent && !local.some((l) => plain(l.quote).includes(plain(o.quote)) || plain(o.quote).includes(plain(l.quote))));
    return [...local, ...urgent.map((o) => ({ text: o.finding, quote: o.quote }))];
  }, [report, result]);
  const held = alerts.length > 0 && !checked;
  const later = (result?.others || []).filter((o) => !o.urgent);

  const onRead = async () => {
    setResult({ busy: true });
    try {
      const found = await read(report);
      setResult(found);
      setChecked(false); // the reader may have found something new to look at
      if (found.stones.length === 1) setStone(found.stones[0]);
    } catch (e) {
      setResult({ failed: e.status === 429
        ? 'The generation limit is reached. Fill in the choices below by hand.'
        : e.message === 'unverified'
          ? 'The check for names and dates did not finish, so nothing was read. Try again, or fill in the choices below by hand.'
          : 'The report could not be read. Try again, or fill in the choices below by hand.' });
    }
  };

  const missing = (!stone.where && 'Choose where the stone is.') || (!stone.side && stone.where !== 'bladder' && 'Choose a side.')
    || (stone.backedUp === null && stone.where !== 'bladder' && 'Choose if the kidney is swollen.');

  return (
    <>
      {report.trim() && (
        <div>
          <button type="button" className="btn-primary" disabled={result?.busy} onClick={onRead}>{result?.busy ? 'Reading…' : 'Find the stone in this report'}</button>
          <div className="mt-1.5 text-xs text-steel leading-snug">{readNote}</div>
        </div>
      )}
      {result?.failed && <div role="alert" className="text-warn text-sm">{result.failed}</div>}

      {result?.stones && (
        <div>
          <div className="label-mono">{result.stones.length ? 'Found in the report' : 'No stone found in the report'}</div>
          <div className="mt-1.5 space-y-2">
            {result.stones.map((s) => (
              <button
                key={s.quote + s.where} type="button" aria-pressed={stone.quote === s.quote && stone.where === s.where} onClick={() => setStone(s)}
                className={`block w-full text-left p-3 rounded-md border text-sm ${stone.quote === s.quote && stone.where === s.where ? 'border-blush bg-white/10' : 'border-hairline'}`}
              >
                <span className="font-semibold">{describe(s)}</span>
                <span className="mt-0.5 block text-steel">"{s.quote}"</span>
              </button>
            ))}
          </div>
          <div className="mt-1.5 text-xs text-steel leading-snug">
            Check this against the report.{result.dropped > 0 && ' Something the reader said was left out because its words were not in the report.'}
          </div>
        </div>
      )}

      {held && <HoldBox alerts={alerts} onClear={() => setChecked(true)} />}
      {later.length > 0 && (
        <div className="p-3 rounded-md border border-warn/30 bg-warn/10 text-sm">
          <div className="text-warn font-semibold">Also in the report. The patient view does not show this.</div>
          {later.map((o) => <div key={o.quote} className="mt-1">{o.finding}<span className="block text-steel">"{o.quote}"</span></div>)}
        </div>
      )}

      <Diagnosis title="Kidney stone">
        For a patient who is going home. Not for fever, infected urine, a single kidney, blockage on both sides, or pain you cannot control.
      </Diagnosis>
      <Pills label="Side" value={stone.side} onChange={(side) => set({ side })} options={SIDE_OPTIONS} />
      <Pills label="Where the stone is" value={stone.where} onChange={(where) => set({ where })} options={WHERE} />
      <div>
        <label className="label-mono block" htmlFor="stone-size">Size in mm (optional)</label>
        <input
          id="stone-size" type="number" inputMode="decimal" min="1" max={MAX_MM} step="0.5" value={stone.size ?? ''} className="mt-1.5 field max-w-[8rem]"
          onChange={(e) => { const mm = Number(e.target.value); set({ size: mm > 0 && mm <= MAX_MM ? mm : null }); }}
        />
      </div>
      <Pills label="Kidney is swollen (hydronephrosis)" value={stone.backedUp} onChange={(backedUp) => set({ backedUp })} options={[[false, 'No'], [true, 'Yes']]} />
      <Pills label="Medicine to relax the tube" value={relax} onChange={setRelax} options={[[false, 'No'], [true, 'Yes']]} note="Such as tamsulosin." />
      <ShowButton
        disabled={held || result?.busy} missing={missing}
        onClick={() => onShow({ side: stone.side || 'right', where: stone.where, size: stone.size, backedUp: !!stone.backedUp, relax })}
      />
    </>
  );
}
