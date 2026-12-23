import { useEffect, useMemo, useRef, useState } from 'react';
import { TEXT, buildSteps, spoken } from './content.js';
import { createAnkle } from './scene.js';
import Icon from './icons.jsx';
import './injury.css';

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

// Voices load late in some browsers, so listen for them.
function useVoice(tag) {
  const [voices, setVoices] = useState(() => (canSpeak ? speechSynthesis.getVoices() : []));
  useEffect(() => {
    if (!canSpeak) return undefined;
    const update = () => setVoices(speechSynthesis.getVoices());
    update();
    speechSynthesis.addEventListener?.('voiceschanged', update);
    return () => speechSynthesis.removeEventListener?.('voiceschanged', update);
  }, []);
  const same = (v, t) => v.lang.replace('_', '-').toLowerCase().startsWith(t);
  return voices.find((v) => same(v, tag.toLowerCase())) || voices.find((v) => same(v, tag.slice(0, 2))) || null;
}

const loadModel = () => fetch('/models/right-ankle.glb').then((r) => {
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.arrayBuffer();
});

// Full screen, for the clinician to hold up at the bedside.
export default function PatientView({ side, severity, weight, bonesClear, startLang = 'en', getModel = loadModel, onClose }) {
  const [lang, setLang] = useState(startLang);
  const [index, setIndex] = useState(0);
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
  const ankle = useRef(null);
  const quiz = useRef(false);

  const t = TEXT[lang];
  const steps = useMemo(() => buildSteps({ side, severity, weight, bonesClear }, lang), [side, severity, weight, bonesClear, lang]);
  const step = steps[index];
  const voice = useVoice(t.speech);
  const still = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  useEffect(() => { dialog.current.showModal(); }, []);

  useEffect(() => {
    let gone = false;
    createAnkle(host.current, {
      model: getModel(),
      side,
      still,
      onTap: (hit) => { if (quiz.current) setAnswer(hit ? 'yes' : 'no'); },
      // Runs every frame, so it writes to the page directly.
      onMove: ({ x, y, roll }) => {
        if (roll !== undefined && slider.current) slider.current.value = roll;
        if (x !== undefined && label.current) label.current.style.translate = `${x * host.current.clientWidth}px ${y * host.current.clientHeight}px`;
      },
    }).then((a) => {
      if (gone) { a.dispose(); return; }
      ankle.current = a;
      setStatus('ready');
    }).catch(() => { if (!gone) setStatus('failed'); });
    return () => { gone = true; ankle.current?.dispose(); ankle.current = null; };
  }, [side, still, getModel]);

  // Language is left out on purpose: switching it must not restart the picture.
  useEffect(() => {
    if (status !== 'ready') return;
    const { look, effects } = steps[index];
    quiz.current = !!look.quiz;
    if (look.quiz && answer === 'yes') ankle.current.show({ ...look, view: 'inside', hurt: 1, swell: 1, label: true });
    else if (!look.quiz || answer === null) ankle.current.show({ ...look, ...effects?.[sign] });
  }, [status, index, sign, answer]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!step.signs || held || still) return undefined;
    const id = setInterval(() => setSign((s) => (s + 1) % step.items.length), 3200);
    return () => clearInterval(id);
  }, [step.signs, step.items?.length, held, still]);

  const hush = () => { if (canSpeak) speechSynthesis.cancel(); setSpeaking(false); };
  useEffect(() => hush, []);

  const goTo = (i) => { hush(); setAnswer(null); setSign(0); setHeld(false); setIndex(i); };
  const last = index === steps.length - 1;
  const next = () => goTo(last ? 0 : index + 1);
  const back = () => index && goTo(index - 1);

  const listen = () => {
    if (speaking) { hush(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(answer ? t[answer] : spoken(step));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  };

  const onKeyDown = (e) => {
    if (e.target.type === 'range') return;
    if (e.key === 'ArrowRight' && !last) next();
    if (e.key === 'ArrowLeft') back();
  };

  const showLabel = status === 'ready' && (step.look.label || answer === 'yes');

  return (
    <dialog ref={dialog} className="injury" lang={lang} aria-label={step.title} onClose={onClose} onKeyDown={onKeyDown}>
      <header>
        <div role="group" aria-label="Language">
          {[['en', 'English'], ['es', 'Español']].map(([id, name]) => (
            <button key={id} type="button" lang={id} aria-pressed={lang === id} onClick={() => { hush(); setLang(id); }}>{name}</button>
          ))}
        </div>
        {canSpeak && (
          <button type="button" onClick={listen} disabled={!voice} title={voice ? undefined : t.ui.noVoice} aria-pressed={speaking}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            {speaking ? t.ui.stop : t.ui.listen}
          </button>
        )}
        <button type="button" className="close" aria-label={t.ui.close} onClick={() => dialog.current.close()}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
        </button>
      </header>

      <div className="stage" onPointerDown={() => setMoved(true)}>
        <div ref={host} className="model" role="img" aria-label={t.ui.model} />
        {status !== 'ready' && <p className="status" role="status">{status === 'failed' ? t.ui.failed : t.ui.loading}</p>}
        {showLabel && <div ref={label} className="tag"><b>{t.strap}</b><span>{t.strapName}</span></div>}
        {status === 'ready' && step.look.roll && (
          <label className="roll">
            {t.ui.roll}
            <input ref={slider} type="range" min="0" max="1" step="0.01" defaultValue={still ? 1 : 0} onInput={(e) => ankle.current?.setRoll(Number(e.target.value))} />
          </label>
        )}
        {status === 'ready' && !moved && index === 0 && <p className="hint">{t.ui.turn}</p>}
      </div>

      <section aria-live="polite">
        <h2>{step.title}</h2>
        {step.look.quiz && answer
          ? <p className={answer}>{t[answer]}</p>
          : step.say.map((s) => <p key={s}>{s}</p>)}
        {step.items && (
          <ul>
            {step.items.map((item, i) => (
              <li key={item.icon}>
                {step.signs
                  ? <button type="button" aria-pressed={sign === i} onClick={() => { setSign(i); setHeld(true); }}><Icon name={item.icon} />{item.text}</button>
                  : <><Icon name={item.icon} />{item.text}</>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <nav>
        <button type="button" onClick={back} disabled={index === 0}>{t.ui.back}</button>
        <div className="dots" aria-hidden="true">{steps.map((s, i) => <i key={s.id} className={i === index ? 'on' : ''} />)}</div>
        <button type="button" className="go" onClick={next}>{last ? t.ui.done : t.ui.next}</button>
      </nav>
    </dialog>
  );
}
