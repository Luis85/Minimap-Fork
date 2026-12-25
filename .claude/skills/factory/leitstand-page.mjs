// Der Leitstand als eine HTML-Datei ohne fremde Quellen, für ein Artefakt oder den Browser. Alle Werte kommen aus fremden
// Dateien und werden darum maskiert.
/** Die Stufen eines Pakets in ihrer Reihenfolge. */
export const STAGES = ['geplant', 'im Bau', 'gebaut', 'geprüft', 'freigegeben', 'übertragen']

const MARKS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (value) => String(value ?? '').replace(/[&<>"']/gu, (mark) => MARKS[mark])
const time = (iso) =>
  new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(iso)) + ' UTC'
const link = (url, text) =>
  /^https:\/\/[\w.-]+\//u.test(url ?? '') ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text)

const CSS = `
:root{color-scheme:light dark;--bg:light-dark(#fff,#0a0d18);--ink:light-dark(#10131c,#eef1fb);--soft:light-dark(#eef2ff,#161c30);--strip:#1240e0;--dim:light-dark(#4d5468,#a9b2cc);--line:light-dark(#cdd5ee,#2c3554);--link:light-dark(#1240e0,#9db4ff);--ask:light-dark(#ffe9a8,#4a3a08)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 Inter,system-ui,sans-serif;overflow-wrap:anywhere}
header{background:var(--strip);color:#fff}header p{max-width:70ch;margin:8px 0 0}
header>div,main{max-width:1160px;margin:auto;padding:24px 16px}
h1{font:600 clamp(28px,4vw,40px)/1.1 "Space Grotesk",system-ui,sans-serif;margin:0}
h2{font:600 22px/1.2 "Space Grotesk",system-ui,sans-serif;margin:32px 0 12px}
.ask{background:var(--ask);padding:4px 16px 16px;margin-bottom:24px}.ask h2{margin-top:16px}
ol,ul{margin:0;padding-left:20px}li+li{margin-top:8px}
.head,.pack{display:grid;grid-template-columns:minmax(0,1fr) repeat(6,84px);gap:4px;align-items:start}
.head{font-size:13px;color:var(--dim);padding-bottom:6px}.head span:not(:first-child){text-align:center}
.pack{border-top:1px solid var(--line);padding:12px 0}
.pack strong{display:block}.pack p{margin:2px 0 0;color:var(--dim);font-size:15px}
.step{height:14px;background:var(--soft);margin-top:5px}.step.on{background:var(--strip)}
.word{display:none;font-weight:600}
.areas{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
.areas div{background:var(--soft);padding:14px 16px}.areas p{margin:4px 0 0}
small{color:var(--dim);font-size:13px}header small{color:#fff}a{color:var(--link)}
@media(max-width:760px){.head{display:none}.pack{grid-template-columns:repeat(6,minmax(0,1fr))}.pack>div:first-child{grid-column:1/-1}.word{display:block}}`

function pack(one) {
  const at = STAGES.indexOf(one.stage)
  const notes = [one.benefit, one.hold && `Hält: ${one.hold}`].filter(Boolean)
  return `<div class="pack"><div><strong>${esc(one.title ?? one.id)}</strong><span class="word">${esc(one.stage)}</span>${notes
    .map((note) => `<p>${esc(note)}</p>`)
    .join('')}</div>${STAGES.map((stage, i) => `<div class="step${i <= at ? ' on' : ''}" ${i === at ? `role="img" aria-label="Stufe: ${esc(stage)}"` : 'aria-hidden="true"'}></div>`).join('')}</div>`
}

const question = (q) =>
  `<li>${esc(q.text)}${q.recommendation ? `<br><strong>Empfehlung:</strong> ${esc(q.recommendation)}` : ''}</li>`

const area = (d) =>
  `<div><strong>${link(d.session, d.title)}</strong><p>${esc(d.problem ?? `${d.state}: ${d.doing}`)}</p>${
    d.updated ? `<small>Stand ${esc(time(d.updated))}</small>` : ''
  }</div>`

export function toHtml(state) {
  const done = state.packages.filter((p) => STAGES.indexOf(p.stage) >= STAGES.indexOf('freigegeben')).length
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Leitstand ${esc(state.title)}</title>
<meta name="claude:search" content="Statusseite eines großen Bauvorhabens: was fertig ist, was aufhält, welche Entscheidungen warten und woran die Fachbereiche arbeiten. Balken je Paket, blauer Kopf.">
<style>${CSS}</style></head><body>
<header><div><h1>${esc(state.title)}</h1><p>${esc(state.goal)}</p><p>${done} von ${state.packages.length} Paketen freigegeben${
    state.milestone ? ` · ${esc(state.milestone)}` : ''
  }</p><small>Stand ${esc(time(state.updated))}</small></div></header>
<main><section class="ask"><h2>Wartet auf dich</h2>${state.questions.length ? `<ol>${state.questions.map(question).join('')}</ol>` : 'Gerade nichts.'}</section>
<h2>Pakete</h2><div class="head"><span></span>${STAGES.map((s) => `<span>${esc(s)}</span>`).join('')}</div>${state.packages.map(pack).join('')}
<h2>Fachbereiche</h2><div class="areas">${state.departments.map(area).join('')}</div>
${state.warnings.length ? `<h2>Auffällig</h2><ul>${state.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}</main></body></html>
`
}
