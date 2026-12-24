// A row of choices, one picked at a time. With `many`, any number can be picked
// and `value` is a list.
export default function Pills({ label, options, value, onChange, note, many }) {
  const on = (id) => (many ? value.includes(id) : value === id);
  const pick = (id) => onChange(!many ? id : on(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <div role="group" aria-label={label}>
      <div className="label-mono">{label}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map(([id, name]) => (
          <button key={String(id)} type="button" aria-pressed={on(id)} onClick={() => pick(id)} className={`pill ${on(id) ? 'pill-active' : ''}`}>
            {name}
          </button>
        ))}
      </div>
      {note && <div className="mt-1.5 text-xs text-steel leading-snug">{note}</div>}
    </div>
  );
}
