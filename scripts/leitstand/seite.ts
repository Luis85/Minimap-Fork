/**
 * Der Leitstand als eine HTML-Datei, für ein Artefakt oder den Browser. Oben steht immer die Antwort auf drei Fragen: Wo
 * stehen wir, wo hakt es, wo muss der Nutzer eingreifen. Darunter der Fortschritt des ganzen Vorhabens, dann die Fragen
 * mit Knöpfen, zuletzt die Einzelheiten. Alle Werte kommen aus fremden Dateien und werden darum maskiert. Von
 * außen lädt sie nichts nach, auch keine Schrift.
 */
import { type PageText, STAGES, TEXT } from './beschriftung.ts'
import type { MilestoneView, Overview, StrandView } from './rechnen.ts'
import { script } from './seite-skript.mjs'
import { css } from './seite-stil.ts'

/** Unter diesem Namen liegt das PDF neben der Seite. */
export const PDF = 'leitstand.pdf'

const MARKS: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
type Value = string | number | null | undefined
const esc = (value: Value): string => String(value ?? '').replace(/[&<>"']/gu, (mark) => MARKS[mark] ?? '')
const time = (iso: string): string => {
  const format = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })
  return `${format.format(new Date(iso))} UTC`
}
const each = <T>(items: readonly T[], write: (item: T, index: number) => string): string => items.map(write).join('')
const share = (part: number, of: number): number => (of > 0 ? (part / of) * 100 : 0)
const bullets = (items: readonly string[]): string => `<ul>${each(items, (one) => `<li>${esc(one)}</li>`)}</ul>`
const section = (title: string, body: string): string => (body ? `<h2>${esc(title)}</h2>${body}` : '')
const paragraph = (text: Value, className = ''): string =>
  text ? `<p${className && ` class="${className}"`}>${esc(text)}</p>` : ''

function brief({ summary, questions }: Overview, t: PageText): string {
  const block = (title: string, items: string, empty: string, className = ''): string =>
    `<div${className && ` class="${className}"`}><h3>${esc(title)}</h3>${items || `<p>${esc(empty)}</p>`}</div>`
  const you = each(
    questions,
    (q) =>
      `<li><a href="#frage-${esc(q.id)}">${esc(q.short ?? q.text)}</a>${q.blocks ? `<br>${esc(q.blocks)}` : ''}</li>`
  )
  return `<section class="brief" aria-label="${esc(t.brief)}">${block(t.where, summary.where.length ? bullets(summary.where) : '', t.whereNone)}
${block(t.stuck, summary.stuck.length ? bullets(summary.stuck) : '', t.nowhere)}
${block(t.you, you && `<ul>${you}</ul>`, t.nowhere, you ? 'you' : 'none')}</section>`
}

function milestoneState(m: MilestoneView, { milestoneStates: words }: PageText): string {
  if (!m.total) return words.later
  if (m.delivered >= m.total) return words.delivered
  if (m.proven >= m.total) return words.proven
  if (m.built >= m.total) return words.built
  return m.built ? words.started : words.later
}

const percent = (part: number, of: number, t: PageText): string => t.percent(Math.round(share(part, of)))
const figure = (value: Value, label: string, note: Value = ''): string =>
  `<div><b>${esc(value)}</b><span>${esc(label)}</span>${note ? `<small>${esc(note)}</small>` : ''}</div>`

/** Wie groß ein Strang ist und was gerade geht. Eine Zahl, die niemand belegt hat, fehlt. */
function tiles(one: StrandView, t: PageText): string {
  const { total, built, proven, metrics } = one
  const { ready, next, yours, criteria } = metrics
  const words = t.tiles
  return `<div class="nums">${[
    figure(total, words.total),
    figure(built, words.built, percent(built, total, t)),
    figure(proven, words.proven, words.inReview(built - proven)),
    figure(total - built, words.open),
    typeof ready === 'number' ? figure(ready, words.ready, next) : '',
    yours ? figure(yours, words.yours, words.yoursNote) : '',
    criteria?.total ? figure(t.outOf(criteria.done, criteria.total), words.criteria, words.criteriaNote) : ''
  ].join('')}</div>`
}

function milestoneTable(one: StrandView, t: PageText): string {
  const cells = (m: MilestoneView): string =>
    `<td>${m.total}</td><td>${m.built}</td><td>${m.proven}</td><td>${m.total - m.built}</td><td class="share">${esc(percent(m.built, m.total, t))}</td>`
  const row = (m: MilestoneView): string =>
    `<tr${m.built && m.delivered < m.total ? ' class="now"' : ''}><th scope="row">${esc(m.title)}</th>${cells(m)}<td>${esc(milestoneState(m, t))}</td></tr>`
  const head = each(
    Object.entries(t.columns),
    ([id, word]) => `<th scope="col"${id === 'share' ? ' class="share"' : ''}>${esc(word)}</th>`
  )
  return `<div class="wide" tabindex="0" role="region" aria-label="${esc(t.milestones(one.title))}"><table><thead><tr>${head}</tr></thead><tbody>${each(one.milestones, row)}</tbody><tfoot><tr><th scope="row">${esc(t.sum)}</th>${cells(one)}<td></td></tr></tfoot></table></div>`
}

function areaList({ metrics: { areas } }: StrandView, t: PageText): string {
  if (!areas.length) return ''
  const row = (area: (typeof areas)[number]): string =>
    `<li><span>${esc(area.title)}</span><span>${esc(t.outOf(area.built, area.total))}</span></li>`
  return `<h4>${esc(t.areas)}</h4><ul class="where">${each(areas, row)}</ul>`
}

function strand(one: StrandView, t: PageText): string {
  const bar = (m: MilestoneView): string =>
    `<div style="flex:${m.total} 1 0"><i class="b" style="width:${share(m.built, m.total)}%"></i><i class="p" style="width:${share(m.proven, m.total)}%"></i></div>`
  const label = esc(t.track(one.built, one.total, one.proven))
  const parts = one.milestones.length ? one.milestones : [one]
  return `<div class="strand"><h3>${esc(one.title)}</h3>${paragraph(one.benefit)}
${one.total ? `${tiles(one, t)}<div class="track" role="img" aria-label="${label}">${each(parts, bar)}</div>` : ''}
${one.milestones.length ? milestoneTable(one, t) : ''}${areaList(one, t)}</div>`
}

function progress({ progress: p, cost }: Overview, t: PageText): string {
  const counted = p.total
    ? figure(p.total, t.total) +
      figure(p.built, t.built(percent(p.built, p.total, t))) +
      figure(p.proven, t.proven) +
      figure(p.total - p.built, t.open) +
      figure(p.delivered, t.delivered)
    : ''
  const figures = counted + (cost ? figure(t.usd(cost.usd), cost.note ?? t.costNote) : '')
  const key = `<div class="key"><span><i class="p"></i>${esc(t.key.proven)}</span><span><i class="b"></i>${esc(t.key.built)}</span><span><i class="r"></i>${esc(t.key.rest)}</span></div>${paragraph(t.keyMore, 'paper')}`
  const body = `${figures && `<div class="sum">${figures}</div>`}
${each(p.strands, (one) => strand(one, t))}${p.total ? key : ''}`
  return section(t.whole, body.trim())
}

const button = (label: string, attributes: string): string =>
  `<button type="button" ${attributes}>${esc(label)}</button>`

const question = (q: Overview['questions'][number], t: PageText): string =>
  `<article class="ask" id="frage-${esc(q.id)}" data-question="${esc(q.id)}" data-text="${esc(q.text)}" data-recommendation="${esc(q.recommendation)}">
<div><h3>${esc(q.text)}</h3>${q.recommendation ? `<p><strong>${esc(t.recommendation)}</strong> ${esc(q.recommendation)}</p>` : ''}${paragraph(q.why)}${q.blocks ? paragraph(t.blocks(q.blocks), 'hold') : ''}</div>
<div class="act">${q.recommendation ? button(t.accept, 'class="main" data-choice="empfehlung"') : ''}${button(t.other, 'data-choice="anders"')}
<textarea id="text-${esc(q.id)}" aria-label="${esc(t.answer)}" hidden></textarea>${button(t.sendAnswer, 'data-choice="senden" hidden')}<p class="said" role="status"></p></div></article>`

const steering = (pace: Overview['pace'], t: PageText): string =>
  `<h2 class="screen">${esc(t.steer)}</h2><section id="steuern" class="screen"><p>${esc(t.steerNote)}</p>
<div class="act" style="margin-top:14px">${each(Object.entries(t.pace), ([id, label]) => button(label, `data-steer="${id}" aria-pressed="${id === pace}"`))}
<textarea id="text-wunsch" aria-label="${esc(t.message)}" placeholder="${esc(t.messageHint)}"></textarea>${button(t.sendMessage, 'data-steer="wunsch"')}<p class="said" role="status"></p></div></section>`

function pack(one: Overview['packages'][number], t: PageText): string {
  const at = STAGES.indexOf(one.stage)
  const steps = each(STAGES, (_, i) => `<i${i <= at ? ' class="on"' : ''}></i>`)
  const notes = paragraph(one.benefit) + (one.hold ? paragraph(t.hold(one.hold)) : '')
  return `<div class="pack"><div><strong>${esc(one.title ?? one.id)}</strong>${notes}</div><span>${esc(one.stage)}<span class="steps" aria-hidden="true">${steps}</span></span></div>`
}

function packages({ packages: all }: Overview, t: PageText): string {
  if (!all.length) return ''
  const heldFirst = all.toSorted((a, b) => Number(!a.hold) - Number(!b.hold))
  return section(t.packages, paragraph(t.packagesMore, 'paper note') + each(heldFirst, (one) => pack(one, t)))
}

function department(one: Overview['departments'][number], linked: boolean, t: PageText): string {
  const url = linked && /^https:\/\/[\w.-]+\//u.test(one.session ?? '') ? one.session : undefined
  const title = url ? `<a href="${esc(url)}">${esc(one.title)}</a>` : esc(one.title)
  const doing = one.problem ?? [one.state, one.doing].filter(Boolean).join(': ')
  const updated = one.updated ? `<small>${esc(t.updated(time(one.updated)))}</small>` : ''
  return `<div><h3>${title}</h3>${paragraph(doing)}${updated}</div>`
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

/**
 * Die Seite. `print` ist die Fassung für das PDF: ohne Skript und Steuerung und mit Worten für jemanden,
 * der nur den Bericht liest. `pdf` sagt, ob neben der Seite ein PDF liegt; nur dann gibt es den Knopf dafür.
 */
export function toHtml(state: Overview, { print = false, pdf = false } = {}): string {
  const t = print ? TEXT.print : TEXT.page
  const { summary, questions, recent, warnings } = state
  const updated = t.updated(time(state.updated))
  const save =
    pdf && !print ? ` <a class="pdf" href="${PDF}" download="${esc(fileName(state))}">${esc(t.savePdf)}</a>` : ''
  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(t.documentTitle(state.title))}</title>
<meta name="claude:search" content="${esc(t.search)}">
<style>${css(state.title, updated)}</style></head><body><main>
<header><div class="top"><span>${esc(state.title)}</span><span><span class="state">${esc(t.status(summary.status))}</span> · ${esc(updated)}${save}</span></div>
<h1>${esc(summary.headline)}</h1>${state.goal && state.goal !== summary.headline ? paragraph(`${t.goal} ${state.goal}`, 'paper') : ''}</header>
${brief(state, t)}
${progress(state, t)}
<h2>${esc(t.decisions)}</h2>${questions.length ? each(questions, (q) => question(q, t)) : paragraph(t.noDecisions)}
${print ? '' : steering(state.pace, t)}
${recent.length ? section(t.recent, bullets(recent)) : ''}
${packages(state, t)}
${state.departments.length ? section(t.departments, `<div class="areas">${each(state.departments, (one) => department(one, !print, t))}</div>`) : ''}
${warnings.length ? section(t.warnings, bullets(warnings)) : ''}
</main>${print ? '' : script(TEXT.script)}</body></html>
`
}
