/**
 * Was die Kontextanzeige zur nativen Verdichtung sagt (M15, Ticket 71): die Sperre als Wort und je
 * Eintrag des Protokolls Zeitpunkt, Herkunft, Ausgang und die Werte davor und danach. Ein fehlender
 * Wert ist „Unbekannt“, nie null.
 */
import type { Messages } from '../../../shared/i18n'
import type { CompactionBlock, CompactionRecord } from '../../../shared/sessions/native-compaction'

type Words = Messages['nativeCompaction']

/** Die Sperre als Satzteil; ohne Sperre nichts. */
export function compactionStatus(block: CompactionBlock | undefined, words: Words): string | undefined {
  if (!block) return undefined
  return block === 'unsupported' ? words.unsupported : words.blocked(words.blocks[block])
}

function share(usage: CompactionRecord['before'], words: Words) {
  return usage ? `${Math.round((usage.used / usage.limit) * 100)} %` : words.unknown
}

/** Eine Zeile des Protokolls, etwa „4. Dez. 2026, 14:05 · Anbieter · Abgeschlossen · 91 % → Unbekannt“. */
export function compactionLine(record: CompactionRecord, words: Words, time: (at: number) => string): string {
  const values = `${share(record.before, words)} → ${share(record.after, words)}`
  return [time(record.at), words.triggers[record.trigger], words.states[record.state], values].join(' · ')
}

/** Die jüngsten Einträge zuerst. */
export const recentCompactions = (log: readonly CompactionRecord[], count = 5): CompactionRecord[] =>
  log.slice(-count).reverse()
