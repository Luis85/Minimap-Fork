/** Spielbare Fassungen aus genau dieser Werkbank. Beim Export gelangen nur die sichtbaren
 * Änderungen in die Datei. Chat, Prüfeinträge und interne Rückmeldungen bleiben im Tab. */
import * as v from 'valibot'
import { viewIds } from './map'
import { replay, type Adjustments, type Edition, type Page, type Pages } from './studio-model'

const page = v.picklist([...viewIds, 'R0'] as const)
const presentation = v.object({
  heading: v.pipe(v.string(), v.maxLength(60)),
  hint: v.pipe(v.string(), v.maxLength(180)),
  next: v.picklist(['H1', 'C1', 'B1', 'I1', 'E1', ''] as const),
  questions: v.optional(v.boolean())
})
const version = v.object({
  number: v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(1_000_000)),
  pages: v.record(page, presentation),
  adjustments: v.optional(
    v.record(v.pipe(v.string(), v.regex(/^(?:Start|UC(?:[1-9]|1[0-2]))\/[1-9]\d?\/[A-Z]\d$/)), v.partial(presentation))
  ),
  open: page,
  flow: v.optional(v.pipe(v.string(), v.regex(/^(?:Start|UC(?:[1-9]|1[0-2]))$/)))
})
export interface Package {
  number: number
  pages: Pages
  adjustments?: Adjustments | undefined
  open: Page
  flow?: string | undefined
}
function parse(raw?: string) {
  if (!raw || raw.length > 2_000_000) return
  try {
    const checked = v.safeParse(version, JSON.parse(decodeURIComponent(raw)))
    if (checked.success) return checked.output
  } catch {
    // Fremde oder abgeschnittene Daten liefern keine Anpassungen.
  }
}

export const inPreview =
  window.parent !== window &&
  (location.hash === '#Vorschau' || document.querySelector('#app')?.getAttribute('data-preview') === 'true')
export const packaged: Package | undefined = parse(
  document.querySelector<HTMLElement>('#app')?.dataset['edition'] ?? (inPreview ? window.name : undefined)
)

/** Nur die explizit markierten, statischen Teile des Builds. Das gerenderte Dokument enthält Nutzereingaben. */
const code = document.head.querySelector<HTMLScriptElement>('script[data-zielbild]')?.outerHTML
const style = document.head.querySelector<HTMLStyleElement>('style[data-zielbild]')?.outerHTML
export const portable = !!(code && style)

export function fileOf(edition: Edition, open: Page, flow?: string) {
  const pure: Package = { number: edition.number, pages: edition.pages, adjustments: edition.adjustments, open }
  if (flow) pure.flow = flow
  const data = encodeURIComponent(JSON.stringify(pure))
  const html = (nested: boolean) =>
    '<!doctype html><html lang="de" class="dark"><head><meta charset="utf-8">' +
    '<title>Remote Control · Fassung ' +
    edition.number +
    '</title>' +
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">' +
    '<link rel="icon" href="data:,">' +
    code +
    style +
    '</head><body><div id="app" data-preview="' +
    nested +
    '" data-edition="' +
    data +
    '"></div></body></html>'
  return { data, html }
}

export function downloadEdition(edition: Edition, open: Page) {
  if (!portable) return
  const html = fileOf(edition, open, replay(edition)).html(false)
  const link = document.createElement('a')
  link.download = 'remote-control-' + edition.number + '.html'
  link.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
