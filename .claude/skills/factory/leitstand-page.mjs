// Der Leitstand als eine HTML-Datei, für ein Artefakt oder den Browser. Oben steht immer die Antwort auf drei Fragen: Wo
// stehen wir, wo hakt es, wo muss der Nutzer eingreifen. Darunter der Fortschritt des ganzen Vorhabens, dann die Fragen
// mit Knöpfen, zuletzt die Einzelheiten. Alle Werte kommen aus fremden Dateien und werden darum maskiert.
import { SCRIPT } from './leitstand-control.mjs'

/** Die Stufen eines Pakets in ihrer Reihenfolge. */
export const STAGES = ['geplant', 'im Bau', 'gebaut', 'geprüft', 'freigegeben', 'übertragen']

const MARKS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
const esc = (value) => String(value ?? '').replace(/[&<>"']/gu, (mark) => MARKS[mark])
const time = (iso) =>
  new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }).format(new Date(iso)) + ' UTC'
const link = (url, text) => (/^https:\/\/[\w.-]+\//u.test(url ?? '') ? `<a href="${esc(url)}">${esc(text)}</a>` : esc(text))
const each = (items, write) => items.map(write).join('')
const share = (part, of) => (of > 0 ? (part / of) * 100 : 0)

const CSS = `
:root{color-scheme:light dark;--bg:light-dark(#fff,#1a1a19);--ink:light-dark(#111,#f3f3ef);--dim:light-dark(#55554f,#b4b4ab);--plane:light-dark(#ececec,#292927);--rest:light-dark(#d8d8d4,#3d3d3a);--built:light-dark(#8b8b84,#8b8b84);--proven:light-dark(#111,#f3f3ef);--you:#ffe600;--on:#111}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Hanken Grotesk",system-ui,sans-serif;overflow-wrap:anywhere}
main{max-width:1160px;margin:auto;padding:28px 20px 64px}
h1{font-weight:500;font-size:clamp(30px,4.6vw,48px);line-height:1.08;letter-spacing:-.01em;margin:6px 0 0;max-width:26ch;text-wrap:balance}
h2{font-weight:600;font-size:24px;line-height:1.2;margin:52px 0 14px}h3{font-weight:600;font-size:17px;margin:0 0 6px}
p{margin:0;max-width:70ch}ul{margin:0;padding-left:18px}li+li{margin-top:6px}
.top{display:flex;flex-wrap:wrap;gap:6px 18px;justify-content:space-between;color:var(--dim);font-size:15px}
.state{font-weight:600;color:var(--ink)}
.brief{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin-top:30px}
.brief>div{background:var(--plane);padding:18px 20px 22px}.brief>div+div{border-left:1px solid var(--bg)}
.brief .you{background:var(--you);color:var(--on)}.brief .none{background:var(--plane);color:var(--ink)}.brief a{color:inherit;font-weight:600}
.sum{display:flex;flex-wrap:wrap;gap:12px 36px;margin-bottom:22px}.sum>div{max-width:190px}.sum b{display:block;font-weight:500;font-size:40px;line-height:1.05}.sum span{color:var(--dim);font-size:15px}
.strand+.strand{margin-top:26px}.strand p{color:var(--dim);font-size:15px}
.track{display:flex;gap:3px;margin:10px 0 8px}
.track div{position:relative;height:30px;background:var(--rest);min-width:6px}
.track i{position:absolute;inset:0 auto 0 0}.b{background:var(--built)}.p{background:var(--proven)}
.key{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:14px;color:var(--dim);margin-top:14px}.key i{display:inline-block;width:12px;height:12px;margin-right:6px}.r{background:var(--rest)}
.nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(148px,1fr));gap:3px;margin:14px 0}.nums div{background:var(--plane);padding:12px 14px}.nums b{display:block;font-weight:500;font-size:26px;line-height:1.15;white-space:nowrap}.nums span,.nums small{display:block}.nums span{font-size:15px}
.wide{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{padding:8px 0 8px 16px;border-top:1px solid var(--rest);text-align:right;font-weight:400;vertical-align:top}th:first-child{text-align:left;padding-left:0;min-width:200px}td,thead th{white-space:nowrap}thead th{border:0;color:var(--dim);font-size:14px}.now>*,tfoot>tr>*{font-weight:600}tfoot>tr>*{border-top:2px solid var(--ink)}
h4{font-weight:600;font-size:15px;margin:20px 0 6px}.where{list-style:none;padding:0;columns:3 230px;column-gap:28px;font-size:15px}.where li{display:flex;justify-content:space-between;gap:12px;margin:0;padding:4px 0;border-top:1px solid var(--rest);break-inside:avoid}.where span+span{white-space:nowrap;font-variant-numeric:tabular-nums}
.ask{border-top:2px solid var(--ink);padding:16px 0 20px;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px 28px}
.ask p+p{margin-top:8px}.hold{color:var(--dim)}
.act{display:flex;flex-wrap:wrap;gap:8px;align-content:start}
button{font:600 15px/1.2 inherit;font-family:inherit;min-height:44px;padding:0 16px;border:1.5px solid var(--ink);background:none;color:var(--ink);cursor:pointer}
button.main,button[aria-pressed=true]{background:var(--ink);color:var(--bg)}button:disabled{opacity:.5;cursor:default}
:focus-visible{outline:3px solid #2f6bff;outline-offset:2px}
textarea{width:100%;min-height:76px;font:16px/1.4 inherit;font-family:inherit;padding:10px;border:1.5px solid var(--dim);background:var(--bg);color:var(--ink)}
.said{flex-basis:100%;font-size:15px}
.pack{display:grid;grid-template-columns:minmax(0,1fr) 170px;gap:4px 24px;padding:12px 0;border-top:1px solid var(--rest)}
.pack p{color:var(--dim);font-size:15px}.pack strong{font-weight:600}.pack>span{text-align:right}.steps{display:flex;gap:3px;margin-top:6px}.steps i{flex:1;height:6px;background:var(--rest)}.steps .on{background:var(--proven)}
.areas{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:3px}.areas div{background:var(--plane);padding:14px 16px}.areas p{font-size:15px}
small{color:var(--dim);font-size:13px}a{color:inherit}
@media print{.nums,.track,tr,.ask,.pack,.areas div,.brief,.sum{break-inside:avoid}h2,h3,h4,.strand>p{break-after:avoid}.act,#steuern,h2:has(+#steuern){display:none}.ask{grid-template-columns:minmax(0,1fr)}.nums{grid-template-columns:repeat(4,1fr)}}
@media(max-width:760px){th,td{padding-left:12px;font-size:15px}thead th{font-size:13px}th:first-child{min-width:130px}tr>:nth-child(n+6){display:none}.brief,.ask{grid-template-columns:minmax(0,1fr)}.brief>div+div{border-left:0;border-top:1px solid var(--bg)}.pack{grid-template-columns:minmax(0,1fr) 110px}}`

const bullets = (items, empty) => (items.length ? `<ul>${each(items, (one) => `<li>${esc(one)}</li>`)}</ul>` : `<p>${esc(empty)}</p>`)

function brief({ summary, questions }) {
  const you = questions.map((q) => `<li><a href="#frage-${esc(q.id)}">${esc(q.short ?? q.text)}</a>${q.blocks ? `<br>${esc(q.blocks)}` : ''}</li>`)
  return `<section class="brief" aria-label="Kurz gesagt"><div><h3>Wo wir stehen</h3>${bullets(summary.where, 'Noch keine Angabe.')}</div>
<div><h3>Wo es hakt</h3>${bullets(summary.stuck, 'Gerade nirgends.')}</div>
<div class="${you.length ? 'you' : 'none'}"><h3>Wo du eingreifen musst</h3>${you.length ? `<ul>${you.join('')}</ul>` : '<p>Gerade nirgends.</p>'}</div></section>`
}

const mileState = (m) =>
  m.delivered >= m.total ? 'im Hauptprojekt' : m.proven >= m.total ? 'belegt' : m.built >= m.total ? 'gebaut, wird geprüft' : m.built ? 'im Bau' : 'kommt noch'

const percent = (part, of) => `${Math.round(share(part, of))} %`
const cells = (m) => `<td>${m.total}</td><td>${m.built}</td><td>${m.proven}</td><td>${m.total - m.built}</td><td>${percent(m.built, m.total)}</td>`

/** Die Zahlen eines Pull Requests: wie viele Tickets, wie viele davon gebaut, belegt, offen, und was gerade geht. */
function figures(one) {
  const { ready, next, yours, criteria } = one.metrics
  const figure = (n, text, note) => `<div><b>${esc(n)}</b><span>${esc(text)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`
  return `<div class="nums">${figure(one.total, 'Tickets')}${figure(one.built, 'gebaut', percent(one.built, one.total))}${figure(one.proven, 'davon belegt', `${one.built - one.proven} in Prüfung`)}${figure(
    one.total - one.built, 'offen'
  )}${Number.isInteger(ready) ? figure(ready, 'davon jetzt baubar', next) : ''}${
    yours ? figure(yours, 'Tickets für dich', 'zusätzlich, geben Bautickets frei') : ''
  }${criteria?.total ? figure(`${criteria.done} von ${criteria.total}`, 'Abnahmekriterien abgehakt', 'erst nach grünem CI-Lauf') : ''}</div>`
}

const areaList = (areas) =>
  areas.length ? `<h4>Tickets nach Bereich, gebaut von allen</h4><ul class="where">${each(areas, (a) => `<li><span>${esc(a.title)}</span><span>${esc(a.built)} von ${esc(a.total)}</span></li>`)}</ul>` : ''

function strand(one) {
  return `<div class="strand"><h3>${esc(one.title)}</h3><p>${esc(one.benefit)}</p>
${figures(one)}<div class="track" role="img" aria-label="${esc(`${one.built} von ${one.total} Tickets gebaut, ${one.proven} belegt`)}">${each(
    one.milestones,
    (m) => `<div style="flex:${m.total} 1 0"><i class="b" style="width:${share(m.built, m.total)}%"></i><i class="p" style="width:${share(m.proven, m.total)}%"></i></div>`
  )}</div>
<div class="wide" tabindex="0" role="region" aria-label="${esc(`Meilensteine: ${one.title}`)}"><table><thead><tr><th scope="col">Meilenstein</th><th scope="col">Tickets</th><th scope="col">gebaut</th><th scope="col">belegt</th><th scope="col">offen</th><th scope="col">Anteil gebaut</th><th scope="col">Zustand</th></tr></thead><tbody>${each(
    one.milestones,
    (m) => `<tr${m.built && m.delivered < m.total ? ' class="now"' : ''}><th scope="row">${esc(m.title)}</th>${cells(m)}<td>${mileState(m)}</td></tr>`
  )}</tbody><tfoot><tr><th scope="row">Zusammen</th>${cells(one)}<td></td></tr></tfoot></table></div>${areaList(one.metrics.areas)}</div>`
}

function progress({ progress: p, cost }) {
  if (!p.total) return ''
  const figure = (n, text) => `<div><b>${esc(n)}</b><span>${esc(text)}</span></div>`
  return `<h2>Das ganze Vorhaben</h2><div class="sum">${figure(p.total, 'Tickets insgesamt')}${figure(p.built, `gebaut, das sind ${percent(p.built, p.total)}`)}${figure(
    p.proven, 'belegt, warten auf deine Abnahme'
  )}${figure(p.total - p.built, 'noch offen')}${figure(p.delivered, 'im Hauptprojekt')}${cost ? figure(`${cost.usd} $`, cost.note ?? 'Verbrauch zu Listenpreisen') : ''}</div>
${each(p.strands, strand)}<div class="key"><span><i class="p"></i>belegt</span><span><i class="b"></i>gebaut, noch in Prüfung</span><span><i class="r"></i>kommt noch</span></div>`
}

const question = (q) => `<article class="ask" id="frage-${esc(q.id)}" data-question="${esc(q.id)}" data-text="${esc(q.text)}" data-recommendation="${esc(q.recommendation)}">
<div><h3>${esc(q.text)}</h3>${q.recommendation ? `<p><strong>Empfehlung:</strong> ${esc(q.recommendation)}</p>` : ''}${q.why ? `<p>${esc(q.why)}</p>` : ''}${q.blocks ? `<p class="hold">Hält auf: ${esc(q.blocks)}</p>` : ''}</div>
<div class="act">${q.recommendation ? '<button type="button" class="main" data-choice="empfehlung">Empfehlung annehmen</button>' : ''}<button type="button" data-choice="anders">Anders antworten</button>
<textarea id="text-${esc(q.id)}" aria-label="Deine Antwort" hidden></textarea><button type="button" data-choice="senden" hidden>Antwort speichern</button><p class="said" role="status"></p></div></article>`

const STEER = [
  ['weiter', 'Weiter wie geplant'],
  ['abschliessen', 'Begonnenes abschließen, nichts Neues'],
  ['anhalten', 'Alles anhalten']
]
const steering = `<h2>Steuern</h2><section id="steuern"><p>Gilt, sobald der Art-Director es gelesen hat. Bereit setzen, mergen und Zugriffe erteilen gehen nur im Chat oder in GitHub.</p>
<div class="act" style="margin-top:14px">${each(STEER, ([id, text]) => `<button type="button" data-steer="${id}" aria-pressed="false">${text}</button>`)}
<textarea id="text-wunsch" aria-label="Nachricht an den Art-Director" placeholder="Nachricht an den Art-Director, etwa was zuerst kommen soll"></textarea><button type="button" data-steer="wunsch">Nachricht speichern</button><p class="said" role="status"></p></div></section>`

function pack(one) {
  const at = STAGES.indexOf(one.stage)
  return `<div class="pack"><div><strong>${esc(one.title ?? one.id)}</strong>${each(
    [one.benefit, one.hold && `Hält: ${one.hold}`].filter(Boolean), (note) => `<p>${esc(note)}</p>`
  )}</div><span>${esc(one.stage)}<span class="steps" aria-hidden="true">${each(STAGES, (_, i) => `<i${i <= at ? ' class="on"' : ''}></i>`)}</span></span></div>`
}

const area = (d) => `<div><h3>${link(d.session, d.title)}</h3><p>${esc(d.problem ?? `${d.state}: ${d.doing}`)}</p>${d.updated ? `<small>Stand ${esc(time(d.updated))}</small>` : ''}</div>`

export function toHtml(state) {
  const { summary, questions, packages, departments, warnings, recent } = state
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Leitstand ${esc(state.title)}</title>
<meta name="claude:search" content="Leitstand eines großen Bauvorhabens: Kurzfassung mit Stand, Hindernissen und offenen Entscheidungen, Fortschritt je Meilenstein als Balken, Fragen mit Knöpfen zum Antworten und Schalter zum Steuern. Weiß, schwarz und ein gelbes Feld für das, was der Nutzer tun muss.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600&display=swap">
<style>${CSS}</style></head><body><main>
<header><div class="top"><span>${esc(state.title)}</span><span><span class="state">${esc(summary.status)}</span> · Stand ${esc(time(state.updated))}</span></div>
<h1>${esc(summary.headline)}</h1></header>
${brief(state)}
${progress(state)}
<h2>Deine Entscheidungen</h2>${questions.length ? each(questions, question) : '<p>Gerade wartet nichts auf dich.</p>'}
${steering}
${recent.length ? `<h2>Zuletzt geschafft</h2>${bullets(recent, '')}` : ''}
<h2>Woran gerade gearbeitet wird</h2>${each(packages.toSorted((a, b) => Number(!a.hold) - Number(!b.hold)), pack)}
<h2>Fachbereiche</h2><div class="areas">${each(departments, area)}</div>
${warnings.length ? `<h2>Auffällig</h2>${bullets(warnings, '')}` : ''}
</main>${SCRIPT}</body></html>
`
}
