/**
 * Liest die Roadmap wie `leseRoadmap` in scripts/ueberblick/dokumente.ts, nur so viel, wie der Entwurf braucht. Der
 * Code dort lässt sich von hier nicht einbinden; in der App kommt er aus `src/shared` (remote-control/570).
 */
const horizons = ['Jetzt', 'Danach', 'Später', 'Nicht'] as const
export interface Undertaking {
  titel: string
  horizont: (typeof horizons)[number]
  warum: string
  fertigWenn: string
  /** `2027-01-01 · Konto`; leer heißt Vorschlag. */
  entschieden: string
  /** `epic:…`, `ohne:…`, `#12`, `alle`, `bugs` oder ein Bereich. */
  verweise: string[]
}

const parts = (text: string, mark: string): [string, string][] =>
  text
    .split(new RegExp(`^${mark} +`, 'm'))
    .slice(1)
    .map((part) => [part.split('\n', 1)[0]!.trim(), part.slice(part.indexOf('\n') + 1)])
const field = (block: string, label: string): string =>
  block
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .find((part) => part.startsWith(`**${label}:**`))
    ?.slice(label.length + 5)
    .replace(/\s+/g, ' ')
    .trim() ?? ''

export function readRoadmap(markdown: string): Undertaking[] {
  return parts(markdown.replaceAll('\r\n', '\n'), '##').flatMap(([title, block]) => {
    const horizont = horizons.find((name) => name === title)
    if (!horizont) return []
    return parts(block, '###').map(([titel, text]) => ({
      titel,
      horizont,
      warum: field(text, 'Warum'),
      fertigWenn: field(text, 'Fertig, wenn'),
      entschieden: field(text, 'Entschieden'),
      verweise: field(text, 'Gehört dazu')
        .split(',')
        .map((one) => one.replaceAll('`', '').trim())
        .filter(Boolean)
    }))
  })
}
