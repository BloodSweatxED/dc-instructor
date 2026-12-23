import { findPictures } from './catalog.js';

// Shown in the main app when the typed complaint has a picture.
export default function ShowPicture({ condition, onPick }) {
  const found = condition.trim() ? findPictures(condition).slice(0, 3) : [];
  if (!found.length) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <span className="label-mono">Show picture</span>
      {found.map(({ id, name, draft }) => (
        <button key={id} type="button" className="pill" onClick={() => onPick({ id, text: condition })}>{name}{draft && <span className="ml-1.5 text-warn">draft</span>}</button>
      ))}
    </div>
  );
}
