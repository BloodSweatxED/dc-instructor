// A row of choices, one picked at a time.
export default function Pills({ label, options, value, onChange, note }) {
  return (
    <div role="group" aria-label={label}>
      <div className="label-mono">{label}</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {options.map(([id, name]) => (
          <button key={String(id)} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`pill ${value === id ? 'pill-active' : ''}`}>
            {name}
          </button>
        ))}
      </div>
      {note && <div className="mt-1.5 text-xs text-steel leading-snug">{note}</div>}
    </div>
  );
}
