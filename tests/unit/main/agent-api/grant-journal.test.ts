/**
 * Der Dienst über dem Journal der Erteilungen (agenten-zugriff/45): Abgleich beim Start mit `agentApiAccess`, erst die
 * Zeile, dann die Wirkung, und Zeilen, die sich nicht schreiben ließen.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGrantJournal, type PreGrantedAccess } from '@src/main/agent-api'
import type { GrantFact, GrantWay } from '@src/shared/agent-api/grant-journal'
import { absolutePath } from '@src/shared/brands'
import { memoryGrantJournalFile, type MemoryGrantJournalFile } from '@tests/fakes/grant-journal'

const U = absolutePath('/u')
let file: MemoryGrantJournalFile
let now = 1_000
const log = { error: vi.fn() }

beforeEach(() => {
  file = memoryGrantJournalFile()
  now = 1_000
  vi.clearAllMocks()
})

/** Ein neuer Lauf über denselben Dateien; `access` ist, was `agentApiAccess` beim Start sagt. */
function started(access: PreGrantedAccess | undefined) {
  const journal = createGrantJournal({ file, now: () => now, platform: 'posix', log })
  journal.start(access)
  return journal
}

/** Was seit `from` dazukam, ohne Zeit und Nummer. */
const added = (from = 0) =>
  file.entries.slice(from).map(({ seq: _seq, at: _at, ...fact }) => fact as Record<string, unknown>)

const running = (kind: 'granted' | 'ended', way: GrantWay): GrantFact => ({
  kind,
  holder: 'client:a',
  environment: U,
  level: 'see',
  term: '1h',
  way
})

describe('der erste Start', () => {
  it('beginnt das Journal und nimmt auf, was schon galt, nicht als fremd', () => {
    started({ '/u': { 'client:a': 'see', 'agent:b': 'off' }, '/v': { 'client:a': 'control' } })
    const known = { term: 'stored', way: 'before-journal' }
    expect(added()).toEqual([
      { kind: 'began' },
      { kind: 'granted', holder: 'client:a', environment: '/u', level: 'see', ...known },
      { kind: 'blocked', holder: 'agent:b', environment: '/u', ...known },
      { kind: 'granted', holder: 'client:a', environment: '/v', level: 'control', ...known }
    ])
  })

  it('beginnt auch ohne Erteilungen, und nur einmal', () => {
    started({})
    started({})
    expect(added()).toEqual([{ kind: 'began' }])
    started({ '/u': { 'client:a': 'see' } })
    expect(added(1)).toMatchObject([{ kind: 'granted', way: 'outside' }])
  })
})

describe('der Abgleich mit agentApiAccess', () => {
  const own = { '/u': { 'client:a': 'see', 'client:b': 'off' } } as const
  /** Erteilt und auf „Aus“ gestellt in den Einstellungen; danach endet der Lauf. */
  function granted(): number {
    const journal = started({})
    expect(journal.storing(own, 'settings')).toEqual({ ok: true })
    return file.entries.length
  }

  it('eine ehrliche Erteilung ist nicht fremd', () => {
    const from = granted()
    started(own)
    started({ '/u/': { ...own['/u'] } })
    expect(added(from)).toEqual([])
  })

  it.each<[string, PreGrantedAccess, object]>([
    [
      'eingetragen',
      { '/u': { ...own['/u'], 'client:c': 'control' } },
      { kind: 'granted', holder: 'client:c', level: 'control' }
    ],
    ['gehoben', { '/u': { ...own['/u'], 'client:a': 'control' } }, { kind: 'raised', level: 'control', before: 'see' }],
    ['gesenkt', { '/u': { ...own['/u'], 'client:a': 'view' } }, { kind: 'lowered', level: 'view', before: 'see' }],
    ['entfernt', { '/u': { 'client:b': 'off' } }, { kind: 'ended', holder: 'client:a', level: 'see' }],
    [
      '„Aus“ gesetzt',
      { '/u': { 'client:a': 'off', 'client:b': 'off' } },
      { kind: 'blocked', holder: 'client:a', before: 'see' }
    ],
    ['„Aus“ entfernt', { '/u': { 'client:a': 'see' } }, { kind: 'unblocked', holder: 'client:b' }],
    [
      '„Aus“ gehoben',
      { '/u': { 'client:a': 'see', 'client:b': 'see' } },
      { kind: 'granted', holder: 'client:b', level: 'see' }
    ]
  ])('von Hand %s: eine Zeile „außerhalb“, beim nächsten Start keine mehr', (_case, access, line) => {
    const from = granted()
    started(access)
    expect(added(from)).toEqual([
      expect.objectContaining({ ...line, environment: '/u', term: 'stored', way: 'outside' })
    ])
    started(access)
    expect(file.entries).toHaveLength(from + 1)
  })

  it('widerrufen und von Hand wieder eingetragen, fällt es auf', () => {
    const journal = started({})
    journal.storing({ '/u': { 'client:a': 'see' } }, 'settings')
    journal.storing({}, 'window-list')
    const from = file.entries.length
    started({ '/u': { 'client:a': 'see' } })
    expect(added(from)).toMatchObject([{ kind: 'granted', way: 'outside' }])
  })

  it('eine laufende Erteilung zählt nicht als gespeicherte; nach einem Absturz endet sie mit dem Kern', () => {
    started({}).give(running('granted', 'cli-grant'))
    const from = file.entries.length
    started({ '/u': { 'client:a': 'see' } })
    expect(added(from)).toEqual([
      running('ended', 'core-ended'),
      expect.objectContaining({ kind: 'granted', term: 'stored', way: 'outside' })
    ])
  })

  it('ließ sich die Einstellung nicht lesen, schreibt er nichts und hält beim nächsten Start nichts für fremd', () => {
    const from = granted()
    started(undefined)
    expect(added(from)).toEqual([])
    started(own)
    expect(added(from)).toEqual([])
  })

  it('ließ sich die Einstellung beim ersten Start nicht lesen, holt der nächste die Aufnahme nach', () => {
    started(undefined).give(running('granted', 'cli-grant'))
    started({ '/u': { 'client:b': 'see' } })
    expect(added(1)).toEqual([
      { kind: 'began' },
      running('ended', 'core-ended'),
      expect.objectContaining({ kind: 'granted', holder: 'client:b', way: 'before-journal' })
    ])
  })

  it('fehlt der Anfang neben kaputten Zeilen, gilt das Unbekannte als fremd, nicht als alt', () => {
    file.broken = 1
    started({ '/u': { 'client:a': 'see' } })
    expect(added()).toMatchObject([{ kind: 'granted', way: 'outside' }])
  })

  it.each([
    ['einem Journal neuerer Fassung', { newer: true }, 'newer-version'],
    ['einem unlesbaren Journal', { unreadable: true }, 'unreadable']
  ])(
    'mit %s gleicht er nicht ab, sagt es dem Protokoll und trägt danach nur echte Änderungen ein',
    (_case, state, reason) => {
      const from = granted()
      Object.assign(file, state)
      const fremd = { '/u': { 'client:z': 'control' } } as const
      const journal = started(fremd)
      expect(file.entries).toHaveLength(from)
      expect(log.error).toHaveBeenCalledExactlyOnceWith('agent-api.grant-journal', reason)
      file.unreadable = false
      journal.storing({ '/u': { ...fremd['/u'], 'client:y': 'see' } }, 'settings')
      expect(added(from)).toMatchObject([{ kind: 'granted', holder: 'client:y', way: 'settings' }])
    }
  )

  it('übergeht einen Schlüssel, der kein Halter ist', () => {
    started({ '/u': { fremd: 'control' } })
    expect(added()).toEqual([{ kind: 'began' }])
  })
})

describe('scheitert das Schreiben', () => {
  it('gilt keine neue Stufe; ein Ende wirkt, und seine Zeile kommt mit seiner Zeit vor der nächsten', () => {
    const journal = started({ '/u': { 'client:a': 'see' } })
    const from = file.entries.length
    file.failWrites = true
    expect(journal.give(running('granted', 'window-card'))).toEqual({ reason: 'not-recorded' })
    expect(journal.storing({ '/u': { 'client:a': 'control' } }, 'settings')).toEqual({ reason: 'not-recorded' })
    now = 2_000
    expect(journal.storing({}, 'window-list')).toEqual({ ok: true })
    // Der Zuhörer der Einstellung sieht dasselbe noch einmal: keine zweite Zeile.
    journal.stored({})
    now = 3_000
    file.failWrites = false
    expect(journal.give(running('granted', 'window-card'))).toEqual({ ok: true })
    expect(file.entries.slice(from)).toMatchObject([
      { kind: 'ended', term: 'stored', way: 'window-list', at: 2_000 },
      { kind: 'granted', term: '1h', way: 'window-card', at: 3_000 }
    ])
  })

  it('nennt das Protokoll es einmal bis zum nächsten Erfolg, ohne einen Eintrag', () => {
    const journal = started({})
    file.failWrites = true
    for (let at = 0; at < 3; at++) journal.take(running('ended', 'expired'))
    expect(log.error.mock.calls).toEqual([['agent-api.grant-journal', 'write-failed']])
  })
})

describe('eine Seite', () => {
  it('neueste zuerst, nur der Ordner oder jeder, und die nächste ab der Nummer', () => {
    const journal = started({})
    for (const environment of ['/u', '/v', '/u/', '/u'])
      journal.give({ ...running('granted', 'cli-grant'), environment: absolutePath(environment) } as GrantFact)
    const seqs = (page: ReturnType<typeof journal.page>) =>
      'reason' in page ? page.reason : [page.entries.map(({ seq }) => seq), page.more]
    expect(seqs(journal.page({ limit: 2, environment: U }))).toEqual([[5, 4], true])
    expect(seqs(journal.page({ limit: 2, environment: U, before: 4 }))).toEqual([[2, 1], false])
    expect(seqs(journal.page({ limit: 9 }))).toEqual([[5, 4, 3, 2, 1], false])
    expect(journal.page({ limit: 1 })).toMatchObject({ began: 1_000, unreadable: 0 })
    file.unreadable = true
    expect(journal.page({ limit: 1 })).toEqual({ reason: 'journal-unreadable' })
  })
})
