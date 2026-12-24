import { useState } from 'react';
import Pills from './Pills.jsx';
import { ShowButton } from './setup-parts.jsx';
import { startOptions } from './topics/index.js';

// The clinician's choices for any topic, drawn from its list of options.
export default function TopicSetup({ topic, onShow }) {
  const [options, setOptions] = useState(() => startOptions(topic));
  const asked = topic.options.filter(({ when }) => !when || when(options));
  const missing = asked.filter(({ id }) => options[id] === null).map(({ label }) => label);
  return (
    <>
      {asked.map(({ id, label, choices, many }) => (
        <Pills key={id} label={label} options={choices || many} many={!!many} value={options[id]} onChange={(value) => setOptions((o) => ({ ...o, [id]: value }))} />
      ))}
      {topic.note && <p className="text-xs text-steel leading-snug">{topic.note}</p>}
      <ShowButton onClick={() => onShow(options)} missing={missing.length > 0 && `Choose: ${missing.join(', ')}.`} />
    </>
  );
}
