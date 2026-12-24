import { useMemo, useState } from 'react';
import Pills from './Pills.jsx';
import { readReport } from './pregnancy-report.js';
import { Diagnosis, Found, HoldBox, ShowButton, useForReport } from './setup-parts.jsx';

const ALERTS = {
  womb: 'The report may describe a pregnancy in the womb. These pictures say none can be seen yet.',
  outside: 'The report may describe an ectopic pregnancy or a mass. These pictures are not for that.',
  fluid: 'The report mentions fluid or blood in the pelvis.',
  region: 'This does not look like a pelvic ultrasound report.',
  unsaid: 'The report does not say whether a pregnancy is seen in the womb.',
};
const SEEN = { clear: 'None seen', check: 'Needs your review', unknown: 'Not mentioned' };

export default function PregnancySetup({ report, onShow }) {
  const [checked, setChecked] = useForReport(report, false);
  const [place, setPlace] = useState(null);
  const found = useMemo(() => readReport(report), [report]);
  const alerts = found?.alerts || [];
  const held = alerts.length > 0 && !checked;

  return (
    <>
      {found && <Found rows={[['In the womb', SEEN[found.womb]], ['Outside it', SEEN[found.outside]], ['Free fluid', SEEN[found.fluid]]]} />}
      {held && <HoldBox alerts={alerts.map((a) => ({ text: ALERTS[a.type], quote: a.quote }))} onClear={() => setChecked(true)} />}
      <Diagnosis title="Pregnancy of unknown location">
        For a stable patient with a positive test and no pregnancy seen on ultrasound, in the womb or outside it. If the hCG is above your cutoff for seeing a pregnancy, talk with OB first.
      </Diagnosis>
      <Pills label="Repeat blood test in 2 days" value={place} onChange={setPlace} options={[['here', 'Back here'], ['clinic', 'OB clinic']]} />
      <ShowButton disabled={held} missing={!place && 'Choose where the repeat test will be.'} onClick={() => onShow({ place })} />
    </>
  );
}
