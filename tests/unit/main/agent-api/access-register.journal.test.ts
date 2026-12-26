/**
 * Was das Register dem Journal der Erteilungen sagt, wenn der Zeitgeber zu spät kommt (agenten-zugriff/45): Eine Stufe, deren
 * Frist um ist, endete mit ihr, nicht durch das, was danach geschah. Dazu, was ohne Zeile gilt, je Stufe und Frist (M2-82).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAccessRegister, createGrantJournal } from '@src/main/agent-api'
import { ACCESS_DURATIONS, GRANT_LEVELS, type AccessDuration, type GrantLevel } from '@src/shared/agent-api/access'
import type { GrantFact } from '@src/shared/agent-api/grant-journal'
import { holderKey, type AccessHolder } from '@src/shared/agent-api/caller'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { clientId, codex, U } from '@tests/support/agent-api-example'

const holder: AccessHolder = { kind: 'client', clientId }
const QUARTER = 15 * 60_000
let now = 0
let facts: GrantFact[] = []
beforeEach(() => {
  now = 1_000
  facts = []
})

/** Ein Register, dessen Zeitgeber nie feuert. */
const register = (more: Partial<Parameters<typeof createAccessRegister>[0]> = {}) =>
  createAccessRegister({
    now: () => now,
    timer: () => ({ dispose: vi.fn() }),
    events: recordingEvents('test', () => now),
    platform: 'posix',
    preGranted: () => ({}),
    journal: {
      give: (fact) => {
        facts.push(fact)
        return { ok: true }
      },
      take: (...ended) => void facts.push(...ended)
    },
    ...more
  })

it('neu erteilt nach der Frist: erst das Ende durch die Frist, dann eine neue Erteilung, keine Hebung', () => {
  const access = register()
  access.grant(holder, U, 'see', '15m', 'window-card')
  now += QUARTER + 1
  access.grant(holder, U, 'control', '1h', 'cli-grant')
  expect(facts.slice(1)).toMatchObject([
    { kind: 'ended', level: 'see', term: '15m', way: 'expired' },
    { kind: 'granted', level: 'control', term: '1h', way: 'cli-grant' }
  ])
})

it('lässt sich die neue Erteilung nach der Frist nicht eintragen, steht das Ende der alten trotzdem nur einmal da', () => {
  const file = memoryGrantJournalFile()
  const journal = createGrantJournal({ file, now: () => now, platform: 'posix', log: { error: vi.fn() } })
  journal.start({})
  const events = recordingEvents('test', () => now)
  const access = register({ journal, events })
  access.grant(holder, U, 'see', '15m', 'window-card')
  now += QUARTER + 1
  file.failWrites = true
  expect(access.grant(holder, U, 'see', '15m', 'window-card')).toEqual({ reason: 'not-recorded' })
  expect(access.overview(U).grants).toEqual([])
  file.failWrites = false
  expect(access.grant(holder, U, 'see', '15m', 'window-card')).toEqual({ ok: true })
  access.dispose()
  expect(file.entries.slice(1)).toMatchObject([
    { kind: 'granted', way: 'window-card' },
    { kind: 'ended', way: 'expired' },
    { kind: 'granted', way: 'window-card' },
    { kind: 'ended', way: 'core-ended' }
  ])
  // Auch der Strom der Ereignisse hört das Ende, einmal und vor der neuen Erteilung.
  expect(events.events.map(({ name }) => name)).toEqual(['access.granted', 'access.ended', 'access.granted'])
})

it('endet der Kern nach der Frist, endete die Stufe durch sie; eine, die noch läuft, mit dem Kern', () => {
  for (const [later, way] of [
    [QUARTER + 1, 'expired'],
    [1, 'core-ended']
  ] as const) {
    const access = register()
    access.grant(holder, U, 'see', '15m', 'window-card')
    now += later
    access.dispose()
    expect(facts.at(-1)).toMatchObject({ kind: 'ended', way })
  }
})

it('gilt die vorab erteilte Stufe doch nicht, hört das Fenster zuletzt, dass die Karte wieder da ist', () => {
  const access: ReturnType<typeof createAccessRegister> = register({
    // Wie die Einstellung: Sie meldet die Änderung schon beim Schreiben, und dann scheitert das Speichern.
    writePreGrant: (): { reason: 'not-saved' } => {
      access.preGrantsChanged()
      return { reason: 'not-saved' }
    }
  })
  access.check({ caller: codex, required: 'see', environment: U, pageIncluded: true })
  const seen: number[] = []
  access.onChange(() => seen.push(access.overview(U).requests.length))
  expect(access.preGrant(holder, U, 'see', 'settings')).toEqual({ reason: 'not-saved' })
  expect(seen).toEqual([0, 1])
})

describe('ohne schreibbares Journal, je laufender und neuer Stufe und Frist', () => {
  type Term = readonly [GrantLevel, AccessDuration]
  const MINUTE = 60_000
  const terms: Term[] = GRANT_LEVELS.flatMap((level) => ACCESS_DURATIONS.map((duration) => [level, duration] as const))
  /** Seit der laufenden Erteilung sind zehn Minuten um: Auch dieselbe Frist endet jetzt später. */
  const LATER = 10 * MINUTE

  /**
   * Erteilt `held`, zehn Minuten später `next`; `works`: Das Journal lässt sich dabei schreiben. `stored` ist vorab erteilt.
   */
  function granted(held: Term, next?: Term, works = true, stored?: GrantLevel) {
    now = 1_000
    const file = memoryGrantJournalFile()
    const journal = createGrantJournal({ file, now: () => now, platform: 'posix', log: { error: vi.fn() } })
    journal.start({})
    const preGranted = () => (stored ? { [U]: { [holderKey(holder)]: stored } } : {})
    const access = register({ journal, preGranted })
    expect(access.grant(holder, U, ...held, 'window-card')).toEqual({ ok: true })
    now += LATER
    access.check({ caller: codex, required: 'control', environment: U, pageIncluded: true })
    file.failWrites = !works
    const answer = next && access.grant(holder, U, ...next, 'window-card')
    return { access, answer, file }
  }

  /** Was `access` in den nächsten 25 Stunden erlaubt, je Zeitpunkt und Stufe. */
  function allowed(access: ReturnType<typeof register>): boolean[] {
    const from = now
    const seen = [0, 4, 6, 14, 16, 49, 51, 59, 61, 25 * 60].flatMap((minutes) => {
      now = from + minutes * MINUTE
      return GRANT_LEVELS.map(
        (required) => 'ok' in access.peek({ caller: codex, required, environment: U, pageIncluded: true })
      )
    })
    now = from
    return seen
  }

  it.each(terms.flatMap((held) => terms.map((next) => [...held, ...next] as const)))(
    '%s %s, dann %s %s: Was mehr oder länger gäbe, gilt nicht; alles andere sofort',
    (level, duration, nextLevel, nextDuration) => {
      const held: Term = [level, duration]
      const next: Term = [nextLevel, nextDuration]
      const before = allowed(granted(held).access)
      const after = allowed(granted(held, next).access)
      const more = after.some((ok, at) => ok && !before[at])

      const { access, answer, file } = granted(held, next, false)
      expect(answer).toEqual(more ? { reason: 'not-recorded' } : { ok: true })
      expect(allowed(access)).toEqual(more ? before : after)
      // Abgelehnt ist nichts geändert: Die Anfrage nach mehr ist noch offen.
      const asked = level === 'control' || !more ? [] : [{ level: 'control' }]
      expect(access.overview(U).requests).toMatchObject(asked)

      // Lässt sich das Journal wieder schreiben, steht nach der nächsten Zeile jede Stufe darin, die galt.
      file.failWrites = false
      access.revoke(holder, U, 'window-list')
      const kinds = file.entries.map(({ kind }) => kind)
      expect(kinds).toHaveLength(more ? 3 : 4)
      expect(kinds.at(-1)).toBe('ended')
    }
  )

  it.each(GRANT_LEVELS.flatMap((stored) => terms.map((held) => [stored, ...held] as const)))(
    'vorab „%s“, %s %s läuft: Was nichts hebt und nirgends mehr gibt, gilt sofort; alles andere nicht',
    (stored, level, duration) => {
      const held: Term = [level, duration]
      for (const next of terms) {
        const before = allowed(granted(held, undefined, true, stored).access)
        const after = allowed(granted(held, next, true, stored).access)
        const more = after.some((ok, at) => ok && !before[at])
        const raises = GRANT_LEVELS.indexOf(next[0]) > GRANT_LEVELS.indexOf(level)

        const { access, answer } = granted(held, next, false, stored)
        expect(answer, next.join(' ')).toEqual(more || raises ? { reason: 'not-recorded' } : { ok: true })
        expect(allowed(access), next.join(' ')).toEqual(more || raises ? before : after)
      }
    }
  )
})
