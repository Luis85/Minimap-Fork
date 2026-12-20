/**
 * Ein Weg für „etwas ist passiert“ (architecture/135): Neben den Ereignissen des Katalogs gibt es nur Kanäle in drei
 * Klassen, `state`, `stream` und `command` (`role` an `event()`, `src/shared/contract/define.ts`). Ein Kanal ohne
 * Klasse scheitert hier, ebenso ein Kanal `state`, der keinen Zustand trägt (nichts oder ein leeres Objekt): Das wäre
 * ein reines Änderungssignal, und das ist ein Ereignis des Katalogs. Regeln: docs/ereignisse.md, Abschnitt „Kanäle
 * neben dem Katalog“.
 *
 * Dazu meldet kein Kanal dieselbe Tatsache wie ein Ereignis: Ein Kanal im Bereich eines Ereignisses des Katalogs, der
 * kein Zustand ist und dessen Name eine Tatsache nennt (Perfekt auf `-ed`, oder `exit`), steht in `PAIRS` mit Grund.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { contractEntries } from '@src/shared/contract'
import { CHANNEL_ROLES, event, type EventEntry } from '@src/shared/contract/define'
import { coreEventNames, type CoreEventName } from '@src/shared/contract/events'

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

/**
 * Kanäle, die neben einem Ereignis des Katalogs bleiben, je mit dem Ereignis (oder `none`, wenn der Katalog die
 * Tatsache nicht kennt) und dem Grund. Dieselbe Liste steht in docs/ereignisse.md („Paare mit Grund“).
 */
const PAIRS: Record<string, readonly [event: CoreEventName | 'none', reason: string]> = {
  'terminal.exit': [
    'terminal.ended',
    'Das Ende des Stroms eines Terminals mit Code, an die Fläche, die es zeigt (Flusskontrolle, ADR 0026); terminal.ended ist die Tatsache für alle.'
  ],
  'terminal.opened': [
    'none',
    'Antwort an die öffnende Verbindung: Sie bekommt die Terminal-Kennung vor jeder Ausgabe; das Öffnen selbst ist keine Tatsache des Katalogs.'
  ],
  'git.looked': [
    'none',
    'Antwort an das Fenster, das um den nächsten Blick bat (next-look.ts), wenn der Blick nichts Neues fand; git.* meldet nur Änderungen.'
  ]
}

/** Der Bereich eines Namens, ohne Mehrzahl und ohne `user-`: `user-extensions` und `extension` sind ein Bereich. */
const areaOf = (name: string): string => (name.split('.')[0] ?? '').replace(/^user-/, '').replace(/s$/, '')

/** Die Bereiche, in denen der Katalog Tatsachen meldet. */
const factAreas = new Set(coreEventNames.map(areaOf))

/** Ein Name, der eine Tatsache nennt: Perfekt auf `-ed` oder das Ende `exit`. */
const namesFact = (channel: string): boolean => /(ed|exit)$/.test(channel.split('.').at(-1) ?? '')

/** Was an einem Kanal gegen „ein Weg für Tatsachen“ verstößt, als Befund. */
function factProblems(entry: Pick<EventEntry<unknown>, 'channel' | 'role'>, pairs = PAIRS): string[] {
  if (catalog.has(entry.channel)) return [`name-des-katalogs:${entry.channel}`]
  const twin = entry.role !== 'state' && factAreas.has(areaOf(entry.channel)) && namesFact(entry.channel)
  return twin && !(entry.channel in pairs) ? [`tatsache-neben-dem-katalog:${entry.channel}`] : []
}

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

describe('Kein Kanal meldet dieselbe Tatsache wie ein Ereignis, außer den Paaren mit Grund (architecture/135)', () => {
  it.each(channels.map((entry) => [entry.channel, entry] as const))('%s', (_channel, entry) => {
    expect(factProblems(entry)).toEqual([])
  })

  it.each(Object.entries(PAIRS))(
    'Paar %s steht im Vertrag, mit Ereignis des Katalogs und Grund',
    (channel, [twin, reason]) => {
      const entry = channels.find((one) => one.channel === channel)
      expect(entry, channel).toBeDefined()
      // Nur, was die Regel sonst fände: Ein überholter Eintrag fällt auf.
      expect(factProblems(entry!, {})).toEqual([`tatsache-neben-dem-katalog:${channel}`])
      if (twin !== 'none') expect(catalog.has(twin), twin).toBe(true)
      expect(reason.length).toBeGreaterThan(30)
    }
  )

  it('Probe: ein Strom oder Befehl, der eine Tatsache eines Katalogbereichs meldet, scheitert', () => {
    const stream = event('terminal.closed', v.string(), { role: 'stream' })
    expect(factProblems(stream)).toEqual(['tatsache-neben-dem-katalog:terminal.closed'])
    expect(factProblems(event('sessions.ended', v.string(), { role: 'command' }))).toEqual([
      'tatsache-neben-dem-katalog:sessions.ended'
    ])
    expect(factProblems(event('user-extensions.disabled', v.string(), { role: 'command' }))).toEqual([
      'tatsache-neben-dem-katalog:user-extensions.disabled'
    ])
    expect(factProblems(event('ticket.created', v.object({ a: v.string() }), { role: 'state' }))).toEqual([
      'name-des-katalogs:ticket.created'
    ])
  })

  it('Probe: ein Zustand oder ein Kanal außerhalb der Bereiche des Katalogs ist kein Paar', () => {
    expect(factProblems(event('terminal.closed', v.object({ a: v.string() }), { role: 'state' }))).toEqual([])
    expect(factProblems(event('browser.closed', v.string(), { role: 'command' }))).toEqual([])
    expect(factProblems(event('terminal.data', v.string(), { role: 'stream' }))).toEqual([])
  })
})
