import { useEffect, useMemo, useRef, useState } from 'react';
import { PICTURES, UI, clipName, spokenLines } from './content.js';
import { createAnkle } from './ankle-scene.js';
import { createBody } from './body-scene.js';
import { createSkin } from './skin-scene.js';
import { TOPICS as PAINTED } from './paint-looks.js';
import { createStone } from './stone-scene.js';
import { createWomb } from './womb-scene.js';
import Icon from './icons.jsx';
import './injury.css';

const clipFile = (name) => `/voice/${name}.mp3`;

// The last picture style picked on this device. Painted is the first choice.
const STYLE = 'picture-style';
const savedStyle = () => { try { return localStorage.getItem(STYLE) === '3d' ? '3d' : 'painted'; } catch { return 'painted'; } };
const saveStyle = (style) => { try { localStorage.setItem(STYLE, style); } catch { /* private window */ } };

const SCENES = { ankle: createAnkle, stone: createStone, pregnancy: createWomb };
const MODELS = { ankle: 'right-ankle', stone: 'belly', pregnancy: 'belly' };

const loadModel = (name) => fetch(`/models/${name}.glb`).then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.arrayBuffer();
});

// Draws the picture. The older three have their own scene, topics share two.
function draw(host, kind, options, getModel, rest) {
  const { picture, region } = PICTURES[kind];
  if (!picture) return SCENES[kind](host, { ...options, model: getModel(MODELS[kind]), ...rest });
  if (region === 'skin') return createSkin(host, { picture: picture(options), ...rest });
  return createBody(host, { model: getModel(`body-${region}`), side: options.side, picture: { region, paint: PAINTED[kind], ...picture(options) }, ...rest });
}

// Full screen, for the clinician to hold up at the bedside. `kind` picks the
// picture, and `options` are the clinician's choices for it.
export default function PatientView({ kind, options, draft, startLang = 'en', getModel = loadModel, getClip = clipFile, onClose }) {
  const [lang, setLang] = useState(startLang);
  const [index, setIndex] = useState(0);
  const [style, setStyle] = useState(savedStyle);
  const [paints, setPaints] = useState(true); // false on a device that cannot paint
  const [status, setStatus] = useState('loading');
  const [sign, setSign] = useState(0);
  const [held, setHeld] = useState(false); // a warning sign was picked by hand
  const [answer, setAnswer] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [moved, setMoved] = useState(false);
  const dialog = useRef(null);
  const host = useRef(null);
  const label = useRef(null);
  const slider = useRef(null);
  const sides = useRef(null);
  const picture = useRef(null);
  const quiz = useRef(false);
  const player = useRef(null);

  const ui = UI[lang];
  const t = PICTURES[kind].TEXT[lang];
  const steps = useMemo(() => PICTURES[kind].buildSteps(options, lang), [kind, options, lang]);
  const step = steps[index];
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => { dialog.current.showModal(); }, []);

  useEffect(() => {
    let gone = false;
    setStatus('loading');
    draw(host.current, kind, options, getModel, {
      still, style,
      onTap: (hit) => { if (quiz.current) setAnswer(hit ? 'yes' : 'no'); },
      // Runs every frame, so it writes to the page directly.
      onMove: ({ x, y, roll, facing }) => {
        if (roll !== undefined && slider.current) slider.current.value = roll;
        if (facing !== undefined && sides.current) sides.current.className = ['sides turned', 'sides off', 'sides'][Math.sign(facing) + 1];
        if (x !== undefined && label.current) {
          const { clientWidth: w, clientHeight: h } = host.current;
          label.current.style.translate = `${x * w}px ${y * h}px`;
          // The label goes on the side with more room, then slides in if it still does not fit.
          const wide = label.current.offsetWidth;
          const right = Math.max(0, x * w + 32 + wide - w);
          const left = Math.max(0, 32 + wide - x * w);
          label.current.classList.toggle('flip', right > left);
          label.current.style.setProperty('--slide', `${right > left ? left : -right}px`);
        }
      },
    }).then((a) => {
      if (gone) { a.dispose(); return; }
      picture.current = a;
      if (host.current.dataset.style !== style) { setPaints(false); setStyle('3d'); return; }
      setStatus('ready');
    }).catch(() => { if (!gone) setStatus('failed'); });
    return () => { gone = true; picture.current?.dispose(); picture.current = null; };
  }, [kind, options, still, style, getModel]);

  // Language is left out on purpose: switching it must not restart the picture.
  useEffect(() => {
    if (status !== 'ready') return;
    const { look, tag, effects, found } = steps[index];
    quiz.current = !!steps[index].quiz;
    if (found && answer === 'yes') picture.current.show({ tag: found.tag, ...found.look });
    else if (answer === null) picture.current.show({ tag, ...look, ...effects?.[sign] });
  }, [status, index, sign, answer]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!step.signs || held || still) return undefined;
    const id = setInterval(() => setSign((s) => (s + 1) % step.items.length), step.calm ? 6000 : 3200);
    return () => clearInterval(id);
  }, [step.signs, step.calm, step.items?.length, held, still]);

  const hush = () => { player.current?.pause(); player.current = null; setSpeaking(false); };
  useEffect(() => () => player.current?.pause(), []);

  const goTo = (i) => { hush(); setAnswer(null); setSign(0); setHeld(false); setIndex(i); };
  const last = index === steps.length - 1;
  const next = () => goTo(last ? 0 : index + 1);
  const back = () => index && goTo(index - 1);

  const listen = () => {
    if (speaking) { hush(); return; }
    // One player for all the lines: phones only trust the one that was tapped.
    const audio = new Audio();
    const queue = answer ? [step.answers[answer]] : spokenLines(step);
    const stop = () => { if (player.current === audio) hush(); };
    const play = () => {
      if (player.current !== audio) return;
      if (!queue.length) { stop(); return; }
      audio.src = getClip(clipName(lang, queue.shift()));
      audio.play().catch(stop);
    };
    audio.onended = play;
    player.current = audio;
    setSpeaking(true);
    play();
  };

  const onKeyDown = (e) => {
    if (e.target.type === 'range') return;
    if (e.key === 'ArrowRight' && !last) next();
    if (e.key === 'ArrowLeft') back();
  };

  const tag = answer === 'yes' && step.found ? step.found.tag : step.effects?.[sign]?.tag || step.tag;

  return (
    <dialog ref={dialog} className={`injury ${style === 'painted' ? 'painted' : ''}`} lang={lang} aria-label={step.title} onClose={onClose} onKeyDown={onKeyDown}>
      <header>
        <div role="group" aria-label="Language">
          {[['en', 'English'], ['es', 'Español']].map(([id, name]) => (
            <button key={id} type="button" lang={id} aria-pressed={lang === id} onClick={() => { hush(); setLang(id); }}>{name}</button>
          ))}
        </div>
        <button type="button" onClick={listen} aria-pressed={speaking}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          {speaking ? ui.stop : ui.listen}
        </button>
        {draft && <p className="draft">{ui.draft}</p>}
        <button type="button" className="close" aria-label={ui.close} onClick={() => dialog.current.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
      </header>

      <div className="stage" onPointerDown={() => setMoved(true)}>
        <div ref={host} className="model" role="img" aria-label={t.model} />
        {status !== 'ready' && <p className="status" role="status">{status === 'failed' ? ui.failed : t.loading}</p>}
        {status === 'ready' && tag && <div ref={label} className="tag"><b>{tag.title}</b>{tag.name && <span>{tag.name}</span>}</div>}
        {status === 'ready' && <div ref={sides} className="sides off"><span>{ui.right}</span><span>{ui.left}</span></div>}
        {paints && status !== 'failed' && (
          <div role="group" aria-label={ui.style} className="style">
            {[['painted', ui.painted], ['3d', '3D']].map(([id, name]) => (
              <button key={id} type="button" aria-pressed={style === id} onClick={() => { saveStyle(id); setStyle(id); }}>{name}</button>
            ))}
          </div>
        )}
        {status === 'ready' && step.look.roll && (
          <label className="roll">
            {t.roll}
            <input ref={slider} type="range" min="0" max="1" step="0.01" defaultValue={still ? 1 : 0} onInput={(e) => picture.current?.setRoll(Number(e.target.value))} />
          </label>
        )}
        {status === 'ready' && !moved && index === 0 && <p className="hint">{ui.turn}</p>}
      </div>

      <section aria-live="polite">
        <h2>{step.title}</h2>
        {answer
          ? <p className={answer}>{step.answers[answer]}</p>
          : step.say.map((s) => <p key={s}>{s}</p>)}
        {step.choices && (
          <ul className="calm">
            {step.choices.map((choice) => (
              <li key={choice.text}>
                <button type="button" onClick={() => { hush(); setAnswer(choice.right ? 'yes' : 'no'); }}><Icon name={choice.icon} />{choice.text}</button>
              </li>
            ))}
          </ul>
        )}
        {step.items && (
          <ul className={step.calm ? 'calm' : ''}>
            {step.items.map((item, i) => (
              <li key={item.text}>
                {step.signs
                  ? <button type="button" aria-pressed={sign === i} onClick={() => { setSign(i); setHeld(true); }}><Icon name={item.icon} />{item.text}</button>
                  : <><Icon name={item.icon} />{item.text}</>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav>
        <button type="button" onClick={back} disabled={index === 0}>{ui.back}</button>
        <div className="dots" aria-hidden="true">{steps.map((s, i) => <i key={s.id} className={i === index ? 'on' : ''} />)}</div>
        <button type="button" className="go" onClick={next}>{last ? ui.done : ui.next}</button>
      </nav>
    </dialog>
  );
}
