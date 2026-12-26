/** Das Schaubild „Soll und Ist“ als HTML: Schichten von oben nach unten, je Baustein gebaute Tickets grün und offene grau. */
import type { PageText } from './beschriftung.ts'
import { each, esc, paragraph } from './html.ts'
import type { ArchitectureView } from './schaubild.ts'
import { share } from './zahlen.ts'

type Layer = ArchitectureView['layers'][number]
type Part = Layer['parts'][number]
type Words = PageText['architecture']

/** Der Zustand als Wort, damit niemand die Farbe braucht. */
export function partState({ isPlanned, total, built }: Part, words: Words): string {
  if (!isPlanned) return words.unchanged
  if (!total) return words.uncounted
  if (built === total) return words.done
  return built ? words.some(built, total) : words.open
}

const fill = ({ built, total }: { built: number; total: number }): string => ` style="--go:${share(built, total)}%"`

const tickets = (all: Part['tickets'], words: Words): string =>
  `<ul>${each(all, ({ id, title, built }) => `<li${built ? ' class="on"' : ''}><b>${esc(built ? words.built : words.open)}</b> ${esc(title || id)} <small>${esc(id)}</small></li>`)}</ul>`

function part(one: Part, print: boolean, words: Words): string {
  const { title, target, actual } = one
  const row = (label: string, said: string): string =>
    said ? `<p><b>${esc(label)}</b><span>${esc(said)}</span></p>` : ''
  const head = `<h4>${esc(title)}</h4><em>${esc(partState(one, words))}</em>`
  const body = `<div class="head">${head}</div>${row(words.target, target)}${row(words.actual, actual)}`
  if (!one.isPlanned) return `<div class="part none">${body}</div>`
  const small = target || actual ? '' : ' small'
  // Gedruckt lässt sich nichts aufklappen, und alle Tickets sprengten den Bericht.
  if (print || !one.total) return `<div class="part${small}"${fill(one)}><div class="face">${body}</div></div>`
  return `<details class="part${small}"${fill(one)}><summary class="face">${body}</summary>${tickets(one.tickets, words)}</details>`
}

function layer({ title, note, leadsTo, parts }: Layer, print: boolean, words: Words): string {
  const isSmall = ({ target, actual }: Part): boolean => !target && !actual
  const grid = (some: readonly Part[], name: string): string =>
    some.length ? `<div class="${name}">${each(some, (one) => part(one, print, words))}</div>` : ''
  const arrow = `<svg viewBox="0 0 14 24" aria-hidden="true"><path d="M7 0V21M1 15l6 7 6-7"/></svg>`
  return `<section class="layer"><h3>${esc(title)}</h3>${grid(
    parts.filter((one) => !isSmall(one)),
    'parts'
  )}${paragraph(note, 'note')}${grid(parts.filter(isSmall), 'parts tiles')}</section>${leadsTo ? `<p class="leads">${arrow}${esc(leadsTo)}</p>` : ''}`
}

export function architectureHtml(view: ArchitectureView, print: boolean, words: Words): string {
  const { built, total } = view
  const said = words.sum(built, total)
  return `<h2 id="architektur">${esc(view.title || words.title)}</h2><div class="arch">${paragraph(view.intro)}
<div class="whole"${fill(view)} role="img" aria-label="${esc(said)}"></div>${paragraph(`${said} ${words.key}${print ? '' : ` ${words.click}`}`, 'note')}
${each(view.layers, (one) => layer(one, print, words))}</div>`
}
