/** Der Block „Kontingent“ für Seite und PDF und seine Zeilen im Text. Ohne Messungen gibt es ihn nicht. */
import type { PageText } from './beschriftung.ts'
import { each, esc, paragraph } from './html.ts'
import type { QuotaBar, QuotaView } from './kontingent-sicht.ts'

type Words = PageText['quota']

/** Vom Verbrauchten an: was sicher dazukommt, was dazukommen kann. Jeder Teil trägt ein eigenes Muster, nicht nur eine Farbe. */
function gauge(
  title: string,
  { used, from = used, to = from, old }: QuotaBar,
  forecast: boolean,
  words: Words
): string {
  const part = (className: string, at: number, end: number): string =>
    end > at ? `<i class="${className}" style="left:${at}%;width:${end - at}%"></i>` : ''
  const label = forecast ? words.track(title, used, from, to) : words.track(title, used)
  return `<div class="gauge${old ? ' old' : ''}" role="img" aria-label="${esc(label)}">${part('u', 0, used)}${part('m', used, from)}${part('s', from, to)}</div>`
}

/** Nur was in einem der Balken vorkommt, steht darunter erklärt. */
function key(bars: readonly QuotaBar[], words: Words): string {
  const some = (is: (bar: QuotaBar) => boolean): boolean => bars.some(is)
  const entries: [className: string, word: string, shown: boolean][] = [
    ['u', words.used, some(({ old, used }) => !old && used > 0)],
    ['u old', words.old, some(({ old }) => old)],
    ['m', words.least, some(({ used, from = used }) => from > used)],
    ['s', words.most, some(({ from = 0, to = from }) => to > from)],
    ['r', words.rest, some(({ used, to = used }) => to < 100)]
  ]
  const shown = entries.filter(([, , is]) => is)
  return `<div class="key">${each(shown, ([name, word]) => `<span><i class="${name}"></i>${esc(word)}</span>`)}</div>`
}

export function quotaBlock({ windows, note }: QuotaView, print: boolean, words: Words): string {
  if (!windows.length) return ''
  const one = ({ title, figures, forecast, basis, reach, bar }: QuotaView['windows'][number]): string =>
    `<div class="window"><h4>${esc(title)}</h4><p><strong>${esc(figures)}</strong> ${esc(forecast)}</p>
${gauge(title, bar, bar.from !== undefined, words)}${paragraph(reach)}${paragraph(basis, 'fine')}</div>`
  return `<div class="quota"><h3>${esc(words.title)}</h3>${each(windows, one)}
${key(
  windows.map(({ bar }) => bar),
  words
)}${paragraph(print ? note.print : note.page, 'fine')}</div>`
}

/** Dieselben Sätze für das Terminal. */
export const quotaLines = ({ windows, note, sentence }: QuotaView): string[] => [
  ...windows.flatMap(({ title, figures, forecast, basis, reach }) => [
    `- ${title}: ${figures} ${forecast}`,
    ...[reach, basis].flatMap((line) => (line ? [`  ${line}`] : []))
  ]),
  ...(windows.length ? [note.page] : []),
  ...(sentence ? [sentence] : [])
]
