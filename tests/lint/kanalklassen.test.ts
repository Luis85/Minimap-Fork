/**
 * Ein Weg für „etwas ist passiert“ (architecture/135): Neben den Ereignissen des Katalogs gibt es nur Kanäle in drei
 * Klassen, `state`, `stream` und `command` (`role` an `event()`, `src/shared/contract/define.ts`). Ein Kanal ohne
 * Klasse scheitert hier, ebenso ein Kanal `state`, der keinen Zustand trägt (nichts oder ein leeres Objekt): Das wäre
 * ein reines Änderungssignal, und das ist ein Ereignis des Katalogs. Regeln: docs/ereignisse.md, Abschnitt „Kanäle
 * neben dem Katalog“.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { contractEntries } from '@src/shared/contract'
import { CHANNEL_ROLES, event, type EventEntry } from '@src/shared/contract/define'
import { coreEventNames } from '@src/shared/contract/events'

interface Inspectable {
  readonly type: string
  readonly entries?: Readonly<Record<string, unknown>>
}

/** Kein Wert oder ein Objekt ohne Felder: Das trägt keinen Zustand. */
const EMPTY_TYPES = new Set(['void', 'undefined', 'null', 'never'])
const OBJECT_TYPES = new Set(['object', 'strict_object', 'loose_object'])

/** Ob ein Kanal der Klasse `state` einen Zustand trägt. */
function carriesState(schema: Inspectable): boolean {
  if (EMPTY_TYPES.has(schema.type)) return false
  return !OBJECT_TYPES.has(schema.type) || Object.keys(schema.entries ?? {}).length > 0
}

/** Was an der Klasse eines Kanals nicht stimmt, als Befund; leer, wenn alles stimmt. */
function roleProblems(entry: Pick<EventEntry<unknown>, 'channel' | 'role' | 'value'>): string[] {
  if (!entry.role || !(CHANNEL_ROLES as readonly string[]).includes(entry.role)) return [`ohne-klasse:${entry.channel}`]
  if (entry.role === 'state' && !carriesState(entry.value as unknown as Inspectable))
    return [`zustand-ohne-wert:${entry.channel}`]
  return []
}

const catalog = new Set<string>(coreEventNames)

/** Jeder Kanal `event()` des Vertrags außer den Ereignissen des Katalogs selbst. */
const channels = contractEntries.filter(
  (entry): entry is EventEntry<unknown> => entry.kind === 'event' && !catalog.has(entry.channel)
)

describe('Kanäle neben dem Katalog haben eine Klasse (architecture/135)', () => {
  it('es gibt Kanäle zu prüfen', () => {
    expect(channels.length).toBeGreaterThan(50)
  })

  it.each(channels.map((entry) => [entry.channel, entry] as const))('%s', (_channel, entry) => {
    expect(roleProblems(entry)).toEqual([])
  })

  it('Probe: ein Kanal ohne Klasse scheitert', () => {
    const probe = { ...event('probe.changed', v.string(), { role: 'state' }), role: undefined }
    expect(roleProblems(probe)).toEqual(['ohne-klasse:probe.changed'])
    expect(roleProblems({ ...probe, role: 'signal' as never })).toEqual(['ohne-klasse:probe.changed'])
  })

  it('Probe: ein Zustand ohne Wert ist ein Signal und scheitert', () => {
    for (const schema of [v.void(), v.undefined(), v.null(), v.strictObject({}), v.object({})]) {
      expect(roleProblems(event('probe.changed', schema, { role: 'state' }))).toEqual([
        'zustand-ohne-wert:probe.changed'
      ])
    }
    expect(roleProblems(event('probe.changed', v.object({ seq: v.number() }), { role: 'state' }))).toEqual([])
    expect(roleProblems(event('probe.closed', v.strictObject({}), { role: 'command' }))).toEqual([])
  })
})
