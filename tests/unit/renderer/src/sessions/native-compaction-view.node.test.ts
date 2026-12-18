import { describe, expect, it } from 'vitest'
import { messagesFor } from '@src/shared/i18n'
import type { CompactionRecord } from '@src/shared/sessions/native-compaction'
import { compactionLine, compactionStatus, recentCompactions } from '@src/renderer/src/sessions/native-compaction-view'

const words = messagesFor('de').nativeCompaction
const record = (fields: Partial<CompactionRecord>) =>
  ({ id: 'c', trigger: 'provider', state: 'completed', at: 1, ...fields }) as CompactionRecord

describe('Anzeige der nativen Verdichtung', () => {
  it('nennt die Sperre als Wort und ohne Fähigkeit die fehlende Verdichtung', () => {
    expect(compactionStatus(undefined, words)).toBeUndefined()
    expect(compactionStatus('unsupported', words)).toBe('Native Verdichtung nicht verfügbar')
    expect(compactionStatus('running', words)).toBe('Verdichtung gesperrt · Arbeit läuft')
    expect(compactionStatus('observer', words)).toBe('Verdichtung gesperrt · Beobachterzugriff')
    expect(compactionStatus('decision', words)).toBe('Verdichtung gesperrt · Offene Entscheidung')
  })

  it('zeigt Zeitpunkt, Herkunft, Ausgang und Werte; eine fehlende Folgemessung ist unbekannt', () => {
    const before = { used: 910, limit: 1000, origin: 'reported' as const }
    expect(compactionLine(record({ before }), words, () => 'Jetzt')).toBe(
      'Jetzt · Anbieter · Abgeschlossen · 91 % → Unbekannt'
    )
    const after = { used: 120, limit: 1000 }
    expect(compactionLine(record({ trigger: 'requested', after }), words, () => 'Jetzt')).toBe(
      'Jetzt · Auftrag · Abgeschlossen · Unbekannt → 12 %'
    )
    expect(compactionLine(record({ state: 'uncertain' }), words, () => 'Jetzt')).toContain('Ausgang unklar')
  })

  it('zeigt die jüngsten Einträge zuerst', () => {
    const log = ['a', 'b', 'c'].map((id) => record({ id }))
    expect(recentCompactions(log, 2).map((item) => item.id)).toEqual(['c', 'b'])
  })
})
