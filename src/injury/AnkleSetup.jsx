import { useMemo, useState } from 'react';
import Pills from './Pills.jsx';
import { readReport } from './ankle-report.js';
import { Diagnosis, Found, HoldBox, SIDE_OPTIONS, ShowButton, useForReport } from './setup-parts.jsx';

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

export default function AnkleSetup({ report, onShow }) {
  const [picked, setPicked] = useForReport(report); // side chosen by hand
  const [checked, setChecked] = useForReport(report, false);
  const [severity, setSeverity] = useState('off');
  const [weight, setWeight] = useState('asTolerated');

  const found = useMemo(() => readReport(report), [report]);
  const side = picked || (found?.side === 'both' ? null : found?.side) || null;
  // Picking the side answers that alert. The others need a deliberate click.
  const alerts = (found?.alerts || []).filter((a) => !(a.type === 'side' && picked));
  const held = alerts.length > 0 && !checked;
  const mismatch = picked && ['right', 'left'].includes(found?.side) && found.side !== picked;

  return (
    <>
      {found && <Found rows={[['Side', SIDES[found.side] || 'Not stated'], ['Bones', BONES[found.bones]], ['Swelling', SWELLING[found.swelling] || 'Not reported']]} />}
      {held && <HoldBox alerts={alerts.map((a) => ({ text: ALERTS[a.type], quote: a.quote }))} onClear={() => setChecked(true)} />}
      <Diagnosis title="Eversion injury: inner ankle sprain (deltoid ligament)">
        X-rays do not show ligaments, so this is your diagnosis, not the report's. Isolated deltoid sprains are uncommon. Check the proximal fibula and syndesmosis.
      </Diagnosis>
      <Pills label="Side" value={side} onChange={setPicked} options={SIDE_OPTIONS} />
      {mismatch && <div role="status" className="text-warn text-xs">The report says {found.side}. You picked {picked}.</div>}
      <Pills
        label="Show how bad the tear is" value={severity} onChange={setSeverity}
        options={[['off', 'No'], ['mild', 'Mild'], ['moderate', 'Moderate'], ['severe', 'Severe']]}
      />
      <Pills label="Weight bearing" value={weight} onChange={setWeight} options={[['asTolerated', 'As tolerated'], ['none', 'None yet']]} />
      <ShowButton
        disabled={held} missing={!side && 'Choose a side first.'}
        onClick={() => onShow({ side, severity, weight, bonesClear: found?.bones === 'clear' })}
      />
    </>
  );
}
