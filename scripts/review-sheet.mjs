// Writes a page with every line a patient can see, English beside Spanish, for
// the clinician and the translator.   node scripts/review-sheet.mjs sheet.html
import { writeFileSync } from 'node:fs';
import { GROUPS, catalog } from '../src/injury/catalog.js';
import { PICTURES, spokenLines } from '../src/injury/content.js';

const safe = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const lines = (step) => [
  ...spokenLines(step), step.tag?.title, step.tag?.name,
  ...(step.answers ? [step.answers.yes, step.answers.no] : []),
];

// Which choices a line depends on, such as "Cause: Strep".
function when(options, sets, all) {
  return options.flatMap(({ id, label, choices, many }) => {
    if (many) {
      const always = many.filter(([v]) => sets.every((s) => s[id].includes(v))).map(([, name]) => name);
      return always.length ? [`${always.join(' and ')} ticked`] : [];
    }
    const has = (list, v) => list.some((s) => s[id] === v);
    const seen = choices.filter(([v]) => has(sets, v));
    return seen.length < choices.filter(([v]) => has(all, v)).length ? [`${label}: ${seen.map(([, name]) => name).join(' or ')}`] : [];
  }).join('. ');
}

function sheet({ id, name, draft, note, sources = [], options = [] }) {
  const { buildSteps, everyOption } = PICTURES[id];
  const screens = new Map();
  const order = [];
  for (const set of everyOption) {
    const es = buildSteps(set, 'es');
    buildSteps(set, 'en').forEach((step, i, steps) => {
      if (!screens.has(step.id)) {
        screens.set(step.id, new Map());
        order.splice(order.indexOf(steps[i - 1]?.id) + 1, 0, step.id); // right after the screen before it
      }
      const rows = screens.get(step.id);
      const other = lines(es[i]);
      lines(step).forEach((line, j) => {
        if (!line) return;
        const key = `${line}|${other[j]}`;
        if (!rows.has(key)) rows.set(key, { en: line, es: other[j], sets: new Set() });
        rows.get(key).sets.add(set);
      });
    });
  }
  const body = order.map((screen) => screens.get(screen)).map((rows) => `<tbody>${[...rows.values()].map(({ en, es, sets }) => {
    const only = when(options, [...sets], everyOption);
    return `<tr><td>${safe(en)}${only && `<small>Only if ${safe(only)}</small>`}</td><td lang="es">${safe(es)}</td></tr>`;
  }).join('')}</tbody>`).join('');
  return `<section id="${id}">
<h3>${safe(name)}</h3>
<label class="tick"><input type="checkbox" id="ok-${id}" value="${safe(name)}"${draft ? '' : ' checked'}> Approve for patients</label>
${note ? `<p>${safe(note)}</p>` : ''}
<table><thead><tr><th>English</th><th>Spanish</th></tr></thead>${body}</table>
${sources.length ? `<p class="from">Checked against: ${sources.map((s) => `<a href="${safe(s)}">${safe(new URL(s).hostname.replace('www.', ''))}</a>`).join(', ')}</p>` : ''}
</section>`;
}

const all = catalog(true);
const groups = GROUPS.map(([group, name]) => [name, all.filter((e) => e.group === group)]);
const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Picture review sheet</title>
<meta name="claude:search" content="A review sheet for bedside patient pictures. It lists every line a patient can see, English beside Spanish, for ${all.length} common emergency department problems. A clinician ticks the ones to approve and copies the list. A plain two-column table for each problem. Also: translation review, discharge teaching, wording approval.">
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#0b151d);--ink:light-dark(#14212b,#e6edf1);--soft:light-dark(#586872,#9db0bc);--rule:light-dark(#d5dde2,#263844);--band:#122a3a;--red:#c8102e}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{scroll-padding-top:72px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif;overflow-x:clip}
header,main{padding:28px max(16px,calc(50vw - 540px))}header{background:var(--band);color:#fff}
h1{margin:0 0 8px;font-size:clamp(32px,5vw,44px);line-height:1.05}h2{margin:40px 0 0;font-size:28px}h3{margin:0;font-size:22px}
header p{margin:0;max-width:66ch}nav{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:20px}nav b{flex-basis:100%;margin-top:8px}nav a{color:#fff;padding:6px 0}
.bar{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:10px max(16px,calc(50vw - 540px));background:var(--bg);border-bottom:1px solid var(--rule)}
button{min-height:44px;padding:0 18px;border:0;border-radius:6px;background:var(--red);color:#fff;font:600 16px Inter,system-ui,sans-serif;cursor:pointer}
section{padding:28px 0;border-bottom:1px solid var(--rule)}
.tick{display:inline-flex;gap:10px;align-items:center;min-height:44px;font-weight:600;cursor:pointer}.tick input{width:22px;height:22px;accent-color:var(--red)}
table{width:100%;border-collapse:collapse;table-layout:fixed}th{text-align:left;font-size:14px;color:var(--soft)}th,td{padding:7px 16px 7px 0;vertical-align:top}
tbody{border-top:1px solid var(--rule)}tbody tr:first-child{font-weight:700}small{display:block;font-weight:400;font-size:13px;color:var(--soft)}
.from{font-size:14px;color:var(--soft)}a{color:inherit}:focus-visible{outline:3px solid var(--red);outline-offset:2px}
@media print{.bar,nav{display:none}section{break-inside:avoid-page}}
</style></head><body>
<header><h1>Picture review sheet</h1>
<p>Every line a patient can see, English beside Spanish. The first line of each block is the screen title. Tick what is ready, then copy the list.</p>
<nav>${groups.map(([name, list]) => `<b>${name}</b>${list.map((e) => `<a href="#${e.id}">${safe(e.name)}</a>`).join('')}`).join('')}</nav></header>
<div class="bar"><button type="button" id="copy">Copy my approved list</button><span id="count" role="status"></span></div>
<main>${groups.map(([name, list]) => `<h2>${name}</h2>${list.map(sheet).join('')}`).join('')}</main>
<script>{
const boxes = [...document.querySelectorAll('.tick input')], count = document.getElementById('count');
let saved = {};
try { saved = JSON.parse(localStorage.getItem('approved')) || {}; } catch {}
for (const b of boxes) if (b.id in saved) b.checked = saved[b.id];
const show = () => { count.textContent = boxes.filter((b) => b.checked).length + ' of ' + boxes.length + ' approved'; };
document.addEventListener('change', () => { try { localStorage.setItem('approved', JSON.stringify(Object.fromEntries(boxes.map((b) => [b.id, b.checked])))); } catch {} show(); });
document.getElementById('copy').addEventListener('click', async () => {
  const list = 'Approved pictures: ' + boxes.filter((b) => b.checked).map((b) => b.value).join(', ');
  try { await navigator.clipboard.writeText(list); count.textContent = 'Copied.'; } catch { count.textContent = list; }
});
show();
}</script></body></html>
`;
writeFileSync(process.argv[2] || 'review-sheet.html', html);
