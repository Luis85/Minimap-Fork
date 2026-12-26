/**
 * Zeichnet den Prozess als Stück HTML: oben ein Wort und der Engpass, darunter der Weg der Pakete mit der Schleife zurück
 * in die Behebung, dann die Kennzahlen. Zeichen und Kästchen wiederholen nur, was daneben als Text steht; ein
 * Vorleseprogramm überspringt sie. Alle Werte stammen aus fremden Dateien und werden maskiert.
 */
import { each, esc, paragraph } from './html.ts'
import type { MetricLine, ProcessView, Station } from './prozess-saetze.ts'
import type { Word } from './prozess-schwellen.ts'

/** Jedes Wort hat seine Form, damit es ohne Farbe zu erkennen ist. */
const SHAPES: Record<Word | 'neck', string> = {
  läuft: 'M1 0 10 5 1 10z',
  stockt: 'M0 0h4v10H0zM6 0h4v10H6z',
  steht: 'M0 0h10v10H0z',
  'noch keine Aussage': 'M5 0a5 5 0 1 0 0 10A5 5 0 1 0 5 0zM5 2a3 3 0 1 1 0 6 3 3 0 1 1 0-6z',
  neck: 'M0 0 5 4 10 0v10L5 6 0 10z'
}
const shape = (which: Word | 'neck'): string =>
  `<svg class="mark" viewBox="0 0 10 10" aria-hidden="true"><path fill-rule="evenodd" d="${SHAPES[which]}"/></svg>`
const word = (which: Word, doubt = ''): string =>
  `<span class="word">${shape(which)}${esc(which)}${doubt && `<small>${esc(doubt)}</small>`}</span>`

/** So viele Kästchen passen in eine Station; die Zahl darüber stimmt immer. */
const MOST_DOTS = 12
function dots({ count, fixing }: Station): string {
  const all = Array.from({ length: Math.min(count, MOST_DOTS) }, (_, at) => at >= count - fixing)
  return all.length
    ? `<span class="dots" aria-hidden="true">${each(all, (isFixing) => (isFixing ? '<i class="f"></i>' : '<i></i>'))}</span>`
    : ''
}

const ARROW = '<svg class="next" viewBox="0 0 22 14" aria-hidden="true"><path d="M3 7h15M12 2l6 5-6 5"/></svg>'

function station(one: Station, isLast: boolean, view: ProcessView): string {
  const classes = ['station', one.neck ? 'tight' : '', one.count ? '' : 'void'].filter(Boolean).join(' ')
  const chip = one.neck ? `<strong class="chip">${shape('neck')}${esc(view.neck.chip)}</strong>` : ''
  const note = (said: string): string => `<span>${said === one.hollow ? '<i class="f"></i>' : ''}${esc(said)}</span>`
  return `<li class="${classes}"><h3>${esc(one.stage)}</h3><b>${one.count}</b>${dots(one)}${chip}${one.word ? word(one.word) : ''}${each(one.notes, note)}${isLast ? '' : ARROW}</li>`
}

/** Die Schleife hängt unter „gebaut“ und „geprüft“; im schmalen Fenster steht sie zwischen beiden. */
const LOOP_AFTER = 'gebaut'
const loop = ({ loop: said }: ProcessView): string =>
  `<li class="loop"><span class="bend" aria-hidden="true"><svg viewBox="0 0 12 9"><path d="M6 0l6 9H0z"/></svg></span><span>${esc(said)}</span>${ARROW}</li>`

function flow(view: ProcessView): string {
  const last = view.stations.at(-1)
  return `<ol class="flow" aria-label="${esc(view.text.flow)}">${each(
    view.stations,
    (one) => station(one, one === last, view) + (one.stage === LOOP_AFTER ? loop(view) : '')
  )}</ol>${paragraph(view.period, 'note')}`
}

function user({ user: one, neck }: ProcessView): string {
  const chip = one.neck ? ` <strong class="chip">${shape('neck')}${esc(neck.chip)}</strong>` : ''
  const [oldest] = one.questions
  // Gelb steht für den Nutzer schon oben; hier erst, wenn er zu lange gebraucht wird.
  const late = one.word === 'stockt' || one.word === 'steht'
  const value = oldest ? `<a href="#frage-${esc(oldest)}">${esc(one.value)}</a>` : esc(one.value)
  const label = one.count ? `<strong>${esc(one.label)}:</strong> ` : ''
  const details = one.details.length ? `<small>${esc(one.details.join('; '))}</small>` : ''
  return `<div class="turn${late ? ' you' : ''}"><span>${label}${value}${chip}</span>${word(one.word, one.doubt)}${details}</div>`
}

const row = ({ label, value, details, word: which, doubt }: MetricLine): string =>
  `<div><dt>${esc(label)}</dt><dd>${esc(value)}${each(details, (one) => `<small>${esc(one)}</small>`)}</dd><dd>${word(which, doubt)}</dd></div>`
const rows = (lines: readonly MetricLine[]): string => `<dl class="rows">${each(lines, row)}</dl>`

function table({ rows: stages, text: { table: t } }: ProcessView): string {
  const head = each(
    [t.stage, t.count, t.longest, t.dwell, t.moved, t.word],
    (one) => `<th scope="col">${esc(one)}</th>`
  )
  const cellsOf = (one: ProcessView['rows'][number]): [label: string, cell: string | number][] => [
    [t.count, one.count],
    [t.longest, one.longest],
    [t.dwell, one.dwell],
    [t.moved, one.moved],
    [t.word, one.word]
  ]
  const body = each(
    stages,
    (one) =>
      `<tr><th scope="row">${esc(one.stage)}</th>${each(cellsOf(one), ([label, cell]) => `<td data-label="${esc(label)}">${esc(cell)}</td>`)}</tr>`
  )
  return `<div class="wide" role="region" aria-label="${esc(t.label)}"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>${paragraph(t.note, 'note')}`
}

function rest(view: ProcessView): string {
  const { text: t } = view
  const means = each(view.definitions, ({ label, text }) => `<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`)
  return `${table(view)}${rows(view.more)}<h4>${esc(t.definitions)}</h4><p class="note">${esc(t.healthRule)}</p><p class="note">${esc(t.neckRule)}</p><dl class="means">${means}</dl>`
}

/** Was im PDF am Ende steht: Zahlen je Stufe, übrige Kennzahlen und alle Regeln. */
export const processAppendix = (view: ProcessView): string =>
  `<div class="appendix"><h2>${esc(view.text.appendix)}</h2><section class="process">${rest(view)}</section></div>`

/** Der Block „Prozess“. `print` ist die Fassung für das PDF: Die Einzelheiten stehen dort am Ende (`processAppendix`). */
export function processHtml(view: ProcessView, { print = false } = {}): string {
  const { text: t, title, sentence, neck } = view
  const more = print
    ? paragraph(t.inAppendix, 'note')
    : `<details><summary>${esc(t.more)}</summary>${rest(view)}</details>`
  return `<h2>${esc(t.title)}</h2><section class="process" id="prozess"><p class="health">${shape(view.word)}<strong>${esc(title)}.</strong> ${esc(sentence)}</p><p class="neck">${neck.name && `<strong>${esc(neck.name)}</strong> `}${esc(neck.text)}</p>
${flow(view)}
${user(view)}
${rows(view.metrics)}${more}
${each(view.notes, (note) => `<p class="note">${esc(note)}</p>`)}</section>`
}
