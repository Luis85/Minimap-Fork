/**
 * Der Leitstand als eine HTML-Datei, für ein Artefakt oder den Browser. Oben steht immer die Antwort auf drei Fragen: Wo
 * stehen wir, wo hakt es, wo muss der Nutzer eingreifen. Darunter der Prozess, die Fragen mit Knöpfen und der Fortschritt
 * des ganzen Vorhabens, zuletzt die Einzelheiten; im PDF folgen am Ende Zahlen und Regeln, die am Bildschirm eingeklappt
 * sind. Von außen lädt sie nichts nach; die Schrift gibt `bauen.ts` als CSS mit.
 */
import { type PageText, STAGES, TEXT } from './beschriftung.ts'
import { bullets, each, esc, folded, paragraph, type Value } from './html.ts'
import { quotaAppendix, quotaBlock } from './kontingent-seite.ts'
import { type Brief, type BriefItem, briefOf, strandId } from './kurzfassung-sicht.ts'
import type { Process } from './prozess.ts'
import { type ProcessView, viewOf } from './prozess-saetze.ts'
import { processAppendix, processHtml } from './prozess-seite.ts'
import { processCss } from './prozess-stil.ts'
import type { MilestoneView, Overview, StrandView, Tally } from './rechnen.ts'
import { architectureHtml } from './schaubild-seite.ts'
import { architectureCss } from './schaubild-stil.ts'
import { script } from './seite-skript.mjs'
import { css } from './seite-stil.ts'
import { dayAndTime, share, wholeShare } from './zahlen.ts'

/** Unter diesem Namen liegt das PDF neben der Seite. */
export const PDF = 'leitstand.pdf'

const section = (title: string, body: string): string => (body ? `<h2>${esc(title)}</h2>${body}` : '')

function item({ text, target, note, question }: BriefItem): string {
  const said = target ? `<a href="#${esc(target)}">${esc(text)}</a>` : esc(text)
  const mark = question ? ` data-note="${esc(question)}"` : ''
  return `<li${mark}>${said}${note ? `<br>${esc(note)}` : ''}</li>`
}

function brief({ where, stuck, you }: Brief, t: PageText): string {
  const block = (title: string, items: readonly BriefItem[], empty: string, attributes = ''): string =>
    `<div${attributes}><h2>${esc(title)}</h2>${items.length ? `<ul>${each(items, item)}</ul>` : `<p>${esc(empty)}</p>`}</div>`
  return `<section class="brief" aria-label="${esc(t.brief)}">${block(t.where, where, t.whereNone)}
${block(t.stuck, stuck, t.nowhere)}
${block(t.you, you, t.nowhere, ` id="eingreifen" class="${you.length ? 'you' : 'none'}"`)}</section>`
}

function milestoneState(m: MilestoneView, { milestoneStates: words }: PageText): string {
  if (!m.total) return words.later
  if (m.delivered >= m.total) return words.delivered
  if (m.proven >= m.total) return words.proven
  if (m.built >= m.total) return words.built
  return m.built ? words.started : words.later
}

const figure = (value: Value, label: string, note: Value = ''): string =>
  `<div><b>${esc(value)}</b><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`
const builtShare = ({ built, total }: Tally, t: PageText): string => t.percent(wholeShare(built, total))

/** Die Zahlen eines Strangs: wie viele Tickets, wie viele davon gebaut, belegt und offen, und was gerade geht. */
function figures(one: StrandView, t: PageText): string {
  const { figures: words, count, outOf } = t
  const { ready, next, yours, criteria } = one.metrics ?? {}
  const counted = one.total
    ? figure(count(one.total), words.total(one.total)) +
      figure(count(one.built), words.built, builtShare(one, t)) +
      figure(count(one.proven), words.proven, words.inReview(one.built - one.proven)) +
      figure(count(one.total - one.built), words.open)
    : ''
  const more = [
    typeof ready === 'number' ? figure(count(ready), words.ready, next) : '',
    yours ? figure(count(yours), words.yours(yours), words.yoursNote) : '',
    criteria?.total ? figure(outOf(criteria.done, criteria.total), words.criteria, words.criteriaNote) : ''
  ].join('')
  return counted + more && `<div class="nums">${counted}${more}</div>`
}

const cells = (m: Tally, t: PageText): string =>
  each(
    [t.count(m.total), t.count(m.built), t.count(m.proven), t.count(m.total - m.built), builtShare(m, t)],
    (one) => `<td>${esc(one)}</td>`
  )

function milestones(one: StrandView, t: PageText): string {
  if (!one.milestones.length) return ''
  const head = each(Object.values(t.columns), (word) => `<th scope="col">${esc(word)}</th>`)
  const row = (m: MilestoneView): string =>
    `<tr${m.built && m.delivered < m.total ? ' class="now"' : ''}><th scope="row">${esc(m.title)}</th>${cells(m, t)}<td>${esc(milestoneState(m, t))}</td></tr>`
  return `<div class="wide" role="region" aria-label="${esc(t.milestones(one.title))}"><table><thead><tr>${head}</tr></thead><tbody>${each(one.milestones, row)}</tbody><tbody class="all"><tr><th scope="row">${esc(t.sum)}</th>${cells(one, t)}<td></td></tr></tbody></table></div>`
}

function areas({ metrics }: StrandView, print: boolean, t: PageText): string {
  if (!metrics?.areas.length) return ''
  const list = `<ul class="where">${each(metrics.areas, (one) => `<li><span>${esc(one.title)}</span><span>${esc(t.outOf(one.built, one.total))}</span></li>`)}</ul>`
  return print ? `<h4>${esc(t.areas)}</h4>${list}` : folded(t.areas, list)
}

/** Ab so vielen Meilensteinen passten die Lücken zwischen den Teilen des Balkens nicht mehr in ein schmales Fenster. */
const MANY = 40

function strand(one: StrandView, at: number, print: boolean, t: PageText): string {
  const bar = (m: MilestoneView): string =>
    `<div style="flex:${m.total} 1 0"><i class="b" style="width:${share(m.built, m.total)}%"></i><i class="p" style="width:${share(m.proven, m.total)}%"></i></div>`
  const label = esc(t.track(one.built, one.total, one.proven))
  const parts = one.milestones.length ? one.milestones : [one]
  const many = one.milestones.length > MANY ? ' many' : ''
  return `<div class="strand" id="${strandId(at)}"><h3>${esc(one.title)}</h3>${paragraph(one.benefit)}
${figures(one, t)}${one.total ? `<div class="track${many}" role="img" aria-label="${label}">${each(parts, bar)}</div>` : ''}
${milestones(one, t)}${areas(one, print, t)}</div>`
}

/** Von Hand geführt mit dem Hinweis der Leitung, gemessen mit der Zahl der Sitzungen dahinter. */
function costFigure({ cost }: Overview['quota'], t: PageText): string {
  if (!cost) return ''
  return 'sessions' in cost
    ? figure(t.usd(cost.usd), t.costNote, t.costMeasured(cost.sessions))
    : figure(t.usd(cost.usd), cost.note ?? t.costNote)
}

function progress({ progress: p, quota }: Overview, print: boolean, t: PageText): string {
  const counted = p.total
    ? figure(t.count(p.total), t.total(p.total)) +
      figure(t.count(p.built), t.built(builtShare(p, t))) +
      // Was schon in main ist, wartet auf keine Abnahme mehr.
      figure(t.count(p.proven - p.delivered), t.proven) +
      figure(t.count(p.total - p.built), t.open) +
      figure(t.count(p.delivered), t.delivered)
    : ''
  const cost = costFigure(quota, t)
  const key = `<div class="key"><span><i class="p"></i>${esc(t.key.proven)}</span><span><i class="b"></i>${esc(t.key.built)}</span><span><i class="r"></i>${esc(t.key.rest)}</span></div>${paragraph(t.keyMore, 'paper')}`
  const body = `${counted && `<div class="sum" id="vorhaben">${counted}</div>`}${quotaBlock(quota, print, t.quota)}${cost && `<div class="sum cost">${cost}</div>`}
${each(p.strands, (one, at) => strand(one, at, print, t))}${p.total ? key : ''}`
  return section(t.whole, body.trim())
}

const button = (label: string, attributes: string): string =>
  `<button type="button" ${attributes}>${esc(label)}</button>`

const question = (q: Overview['questions'][number], t: PageText): string =>
  `<article class="ask" id="frage-${esc(q.id)}" data-question="${esc(q.id)}" data-text="${esc(q.text)}" data-recommendation="${esc(q.recommendation)}">
<div><h3 id="titel-${esc(q.id)}">${esc(q.text)}</h3>${q.recommendation ? `<p><strong>${esc(t.recommendation)}</strong> ${esc(q.recommendation)}</p>` : ''}${paragraph(q.why)}${q.blocks ? paragraph(t.blocks(q.blocks), 'hold') : ''}</div>
<div class="act" role="group" aria-labelledby="titel-${esc(q.id)}">${q.recommendation ? button(t.accept, 'class="main" data-choice="empfehlung"') : ''}${button(t.other, 'data-choice="anders"')}
<textarea id="text-${esc(q.id)}" aria-label="${esc(t.answer)}" hidden></textarea>${button(t.sendAnswer, 'data-choice="senden" hidden')}<p class="said" role="status"></p></div></article>`

/** Ohne Angabe gilt „weiter wie geplant“, darum ist der Knopf dann gedrückt. */
const steering = (pace: Overview['pace'], t: PageText): string =>
  `<h2 class="screen">${esc(t.steer)}</h2><section id="steuern" class="screen"><p>${esc(t.steerNote)}</p>
<div class="act" style="margin-top:14px">${each(Object.entries(t.pace), ([id, label]) => button(label, `data-steer="${id}" aria-pressed="${id === (pace ?? 'weiter')}"`))}
<textarea id="text-wunsch" aria-label="${esc(t.message)}" placeholder="${esc(t.messageHint)}"></textarea>${button(t.sendMessage, 'data-steer="wunsch"')}<p class="said" role="status"></p></div></section>`

function pack(one: Overview['packages'][number], t: PageText): string {
  const at = STAGES.indexOf(one.stage)
  const steps = each(STAGES, (_, i) => `<i${i <= at ? ' class="on"' : ''}></i>`)
  const notes = paragraph(one.benefit) + (one.holdPrinted ? paragraph(t.hold(one.holdPrinted)) : '')
  return `<div class="pack"><div><strong>${esc(one.title || t.untitled(one.id))}</strong>${notes}</div><span>${esc(one.stage)}<span class="steps" aria-hidden="true">${steps}</span></span></div>`
}

function packages({ packages: all }: Overview, print: boolean, t: PageText): string {
  if (!all.length) return ''
  const list = (some: Overview['packages']): string => each(some, (one) => pack(one, t))
  const free = all.filter(({ hold }) => !hold)
  const rest = print ? list(free) : folded(t.freePackages(free.length, all.length), list(free))
  return section(t.packages, paragraph(t.packagesMore, 'paper note') + list(all.filter(({ hold }) => hold)) + rest)
}

/** Was als Nächstes zur Freigabe steht; den Commit legt fest, wer zusammenführt. */
const cuts = ({ cuts: all }: Overview, t: PageText): string =>
  section(
    t.cut,
    each(
      all,
      ({ milestone, commit, state }) =>
        `<div class="pack"><div><strong>${esc(milestone)}</strong>${paragraph(state)}</div><span>${esc(commit ? t.cutCommit(commit) : t.cutOpen)}</span></div>`
    )
  )

type DepartmentView = Overview['departments'][number]

/** Der Name des Fachbereichs, am Bildschirm mit dem Link auf seine Sitzung. */
function departmentTitle({ title, session }: DepartmentView, print: boolean): string {
  const url = !print && /^https:\/\/[\w.-]+\//u.test(session ?? '') ? session : undefined
  return url ? `<a href="${esc(url)}">${esc(title)}</a>` : esc(title)
}

/** Woran er arbeitet, oder warum seine Laufdatei nicht zu lesen ist. */
function departmentDoing({ problem, state, doing }: DepartmentView, print: boolean): string {
  if (print && problem) return TEXT.print.unread
  return problem ?? [state, doing].filter(Boolean).join(': ')
}

function department(one: DepartmentView, print: boolean, t: PageText): string {
  const updated = one.updated ? `<small>${esc(t.updated(dayAndTime(one.updated)))}</small>` : ''
  const cost = one.usd === undefined ? '' : `<small>${esc(t.departmentCost(t.usd(one.usd)))}</small>`
  return `<div><h3>${departmentTitle(one, print)}</h3>${paragraph(departmentDoing(one, print))}${cost}${updated}</div>`
}

/** Der Name, unter dem der Browser das PDF ablegt, aus Titel und Tag. */
const fileName = ({ title, updated }: Overview): string => {
  const slug = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/gu, '-')
    .slice(0, 60)
  return `${['leitstand', slug, updated.slice(0, 10)].filter(Boolean).join('-').replace(/-{2,}/gu, '-')}.pdf`
}

function status({ status: word }: Brief, { pace }: Overview, t: PageText): string {
  const slowed = pace && word !== 'Angehalten' ? t.slowed[pace] : ''
  return `<span class="state">${esc(t.status(word))}</span>${slowed && ` · ${esc(slowed)}`}`
}

/** Titel, Zustand, Stand und Schlagzeile, im Bericht dazu das Ziel. */
function header(state: Overview, said: Brief, updated: string, { pdf = false, print = false }, t: PageText): string {
  const { title, goal, summary } = state
  const save =
    pdf && !print ? ` <a class="pdf" href="${PDF}" download="${esc(fileName(state))}">${esc(t.savePdf)}</a>` : ''
  const aim = goal && goal !== summary.headline ? paragraph(`${t.goal} ${goal}`, 'paper') : ''
  return `<header><div class="top"><span>${esc(title)}</span><span>${status(said, state, t)} · ${esc(updated)}${save}</span></div>
<h1>${esc(summary.headline)}</h1>${aim}${said.waiting && !print ? `<a class="jump" href="#eingreifen">${esc(said.waiting)}</a>` : ''}</header>`
}

const decisions = ({ questions }: Brief, t: PageText): string =>
  `<h2>${esc(t.decisions)}</h2><div id="entscheidungen">${questions.length ? paragraph(t.decisionsNote, 'note ask-note') + each(questions, (q) => question(q, t)) : paragraph(t.noDecisions)}</div>`

/** Die Einzelheiten unten; ein Abschnitt ohne Inhalt fehlt. */
function details(state: Overview, print: boolean, t: PageText): string {
  const { recent, departments, warningsPrinted: warnings, upkeep } = state
  const strange =
    (warnings.length ? bullets(warnings) : '') +
    (print ? '' : folded(t.upkeep(upkeep.length), upkeep.length ? bullets(upkeep) : ''))
  const cards = each(departments, (one) => department(one, print, t))
  return `${section(t.recent, recent.length ? bullets(recent) : '')}
${cuts(state, t)}
${packages(state, print, t)}
${section(t.departments, cards && `<div class="areas">${cards}</div>`)}
${section(t.warnings, strange)}`
}

/** Der Stand der Seite, und von wann die Kurzfassung ist, wenn sie älter ist. */
const stamp = ({ updated, summary: { outdated } }: Overview, t: PageText): string =>
  t.updated(dayAndTime(updated)) + (outdated && ` · ${t.written(dayAndTime(outdated))}`)

/** Am Ende des PDFs: Zahlen und Regeln, die am Bildschirm eingeklappt sind. */
const appendix = (view: ProcessView | undefined, { quota }: Overview, t: PageText): string =>
  (view ? processAppendix(view) : '') + quotaAppendix(quota, t.quota)

interface PageOptions {
  print?: boolean
  pdf?: boolean
  fonts?: string
  process?: Process | undefined
}

/**
 * Die Seite. `print` ist die Fassung für das PDF: ohne Skript und Steuerung und mit Worten für jemanden,
 * der nur den Bericht liest. `pdf` sagt, ob neben der Seite ein PDF liegt; nur dann gibt es den Knopf dafür. `fonts` ist
 * das CSS der eingebetteten Schrift; ohne sie nimmt der Browser eine des Rechners. Ohne `process` fehlt der Block „Prozess“.
 */
export function toHtml(state: Overview, { print = false, pdf = false, fonts = '', process }: PageOptions = {}): string {
  const t = print ? TEXT.print : TEXT.page
  const view = process && viewOf(process, { print })
  const said = briefOf(state, view, t, print)
  const updated = stamp(state, t)
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(t.documentTitle(state.title))}</title>
<meta name="claude:search" content="${esc(t.search)}">
<style>${fonts}${css(state.title, updated, (process ? processCss : '') + (state.architecture ? architectureCss : ''))}</style></head><body><main>
${header(state, said, updated, { pdf, print }, t)}
${brief(said, t)}
${view ? processHtml(view, { print }) : ''}
${decisions(said, t)}
${state.architecture ? architectureHtml(state.architecture, print, t.architecture) : ''}
${progress(state, print, t)}
${print ? '' : steering(state.pace, t)}
${details(state, print, t)}
${print ? appendix(view, state, t) : ''}
</main>${print ? '' : script(TEXT.script)}</body></html>
`
}
