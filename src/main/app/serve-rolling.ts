/**
 * Eine mitlaufende Ansicht im Terminal von `minimap serve` (remote-control/482, 516): Neues erscheint unten, beim Blättern
 * bleibt die Stelle stehen, und eine Taste blendet aus, was selten zählt. Protokoll, Ereignisse und Leistung unterscheiden
 * sich nur darin, was eine Zeile sagt.
 */
import type { RollingWords } from '../../shared/agent-api/serve-menu-words'
import type { ScreenKey, ScreenLine, ScreenSize } from '../ports/terminal-screen'
import { shown } from './own-command'

/** So viele Einträge bleiben; ältere stehen in der Datei. */
const KEPT = 2_000

export interface RollingEntry {
  text: string
  tone?: ScreenLine['tone']
  /** Bleibt stehen, wenn die Ansicht nur das Wichtige zeigt. */
  counts: boolean
}

interface Numbered extends RollingEntry {
  /** Zählt durch, auch wenn alte Einträge wegfallen: So bleibt die Stelle beim Blättern stehen. */
  number: number
}

/** Fremder Text in einer Zeile, ohne Steuerzeichen. */
export const clean = (text: string): string => shown(text.replaceAll(/\s+/gu, ' '))

const two = (part: number): string => String(part).padStart(2, '0')

/** Die Uhrzeit am Rechner, `17:52:36`. */
export function clockOf(at: Date): string {
  return [at.getHours(), at.getMinutes(), at.getSeconds()].map(two).join(':')
}

/** Bricht um, damit auch eine lange Meldung ganz dasteht; die Folgezeilen rücken ein. */
function wrapped(text: string, columns: number): string[] {
  const width = Math.max(columns, 20)
  const characters = [...text]
  const lines = [characters.slice(0, width).join('')]
  for (let at = width; at < characters.length; at += width - 2)
    lines.push(`  ${characters.slice(at, at + width - 2).join('')}`)
  return lines
}

/** `onlyCounting`: beginnt mit dem Wichtigen statt mit allem. */
export function createRolling(words: RollingWords, { onlyCounting = false } = {}) {
  let entries: Numbered[] = []
  let count = 0
  let filtered = onlyCounting
  /** Der unterste sichtbare Eintrag; ohne läuft die Ansicht mit. */
  let anchor: number | undefined
  /** Was zuletzt zu sehen war: So weit geht es noch hinauf, und so viel ist eine Seite. */
  let above = 0
  let page = 1

  const visible = (): Numbered[] => (filtered ? entries.filter(({ counts }) => counts) : entries)
  const lastOf = (list: readonly Numbered[]): number =>
    anchor === undefined ? list.length - 1 : list.findLastIndex(({ number }) => number <= (anchor ?? 0))

  /** Blättert um `by` Einträge, nach oben negativ; am Ende läuft die Ansicht wieder mit. */
  function move(by: number): void {
    const list = visible()
    const last = lastOf(list)
    const next = by < 0 ? last - Math.min(-by, above) : last + by
    anchor = next >= list.length - 1 ? undefined : list[Math.max(next, 0)]?.number
  }

  return {
    add(entry: RollingEntry): void {
      entries.push({ ...entry, number: ++count })
      if (entries.length > KEPT) entries = entries.slice(-KEPT)
    },
    /** Schreibt den jüngsten Eintrag neu, etwa mit einer höheren Zahl. */
    replaceLast(entry: RollingEntry): void {
      const last = entries.pop()
      if (last) entries.push({ ...entry, number: last.number })
    },
    /** Beim Öffnen: wieder am Ende. */
    follow: (): void => void (anchor = undefined),

    key(key: ScreenKey): void {
      if (key === 'up') move(-1)
      else if (key === 'down') move(1)
      else if (key === 'page-up') move(-page)
      else if (key === 'page-down') move(page)
      else if (key === 'home') move(-Infinity)
      else if (key === 'end') anchor = undefined
      else if (typeof key === 'object' && key.char.toLowerCase() === words.filterKey) {
        filtered = !filtered
        anchor = undefined
      }
    },

    /** `head`: feste Zeilen unter der Überschrift. */
    render({ rows, columns }: ScreenSize, head: readonly ScreenLine[] = []): ScreenLine[] {
      const list = visible()
      const room = Math.max(rows - 3 - head.length, 1)
      const body: ScreenLine[] = []
      // Ist die Stelle inzwischen weggefallen, beginnt die Ansicht beim ältesten Eintrag.
      let at = Math.max(lastOf(list), 0)
      let cut = false
      const from = at
      for (; at >= 0 && body.length < room; at--) {
        const entry = list[at]
        if (!entry) break
        const { tone } = entry
        const lines = wrapped(entry.text, columns).map((text) => ({ text, tone }))
        // Passt der oberste nicht ganz, bleibt sein Ende stehen, und es geht noch weiter hinauf.
        cut = lines.length > room - body.length
        body.unshift(...lines.slice(-(room - body.length)))
      }
      above = at + 1 + (cut ? 1 : 0)
      page = Math.max(from - at - 1, 1)
      if (list.length === 0) body.push({ text: words.empty, tone: 'quiet' })
      const state = [
        filtered ? words.filtered : words.all,
        anchor === undefined ? words.following : words.paused(list.length - 1 - from)
      ]
      return [
        { text: `${words.title} · ${state.join(' · ')}`, tone: 'title' },
        ...head,
        ...body,
        ...Array.from({ length: Math.max(room - body.length, 0) }, () => ({ text: '' })),
        { text: '' },
        { text: words.keys, tone: 'quiet' }
      ]
    }
  }
}
