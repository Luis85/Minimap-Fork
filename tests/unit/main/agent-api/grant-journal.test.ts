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
    expect(journal.storing(own, 'settings', {})).toEqual({ ok: true, gives: true })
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

  it.each<[string, PreGrantedAccess, object]>([
    ['gesenkt', { '/u': { ...own['/u'], 'client:a': 'view' } }, { kind: 'lowered', level: 'view', before: 'see' }],
    ['entfernt', { '/u': { 'client:b': 'off' } }, { kind: 'ended', holder: 'client:a', level: 'see' }],
    [
      '„Aus“ gesetzt',
      { '/u': { 'client:a': 'off', 'client:b': 'off' } },
      { kind: 'blocked', holder: 'client:a', before: 'see' }
    ],
    ['„Aus“ entfernt', { '/u': { 'client:a': 'see' } }, { kind: 'unblocked', holder: 'client:b' }]
  ])(
    'beim Start %s: eine Zeile, die niemanden nennt, denn so sieht auch ein eigenes Ende ohne Zeile aus',
    (_case, access, line) => {
      const from = granted()
      started(access)
      expect(added(from)).toEqual([
        expect.objectContaining({ ...line, environment: '/u', term: 'stored', way: 'unexplained' })
      ])
      started(access)
      expect(file.entries).toHaveLength(from + 1)
    }
  )

  it('widerrufen und von Hand wieder eingetragen, fällt es auf', () => {
    const journal = started({})
    journal.storing({ '/u': { 'client:a': 'see' } }, 'settings', {})
    journal.storing({}, 'window-list', { '/u': { 'client:a': 'see' } })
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

  it('ließ sich die Einstellung beim ersten Start nicht lesen, holt der nächste die Aufnahme nach, und nur er', () => {
    started(undefined).give(running('granted', 'cli-grant'))
    expect(added()).toEqual([{ kind: 'began', unread: true }, running('granted', 'cli-grant')])
    started(undefined)
    started({ '/u': { 'client:b': 'see' } })
    expect(added(2)).toEqual([
      running('ended', 'core-ended'),
      { kind: 'began' },
      expect.objectContaining({ kind: 'granted', holder: 'client:b', way: 'before-journal' })
    ])
    started({ '/u': { 'client:b': 'control' } })
    expect(added(5)).toMatchObject([{ kind: 'raised', way: 'outside' }])
  })

  it('schrieb Minimap die unlesbare Einstellung neu, gilt danach nichts Unbekanntes mehr als alt', () => {
    const journal = started(undefined)
    journal.storing(own, 'settings', {})
    journal.stored(own)
    const from = file.entries.length
    started({ '/u': { ...own['/u'], 'client:z': 'control' } })
    expect(added(from)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
  })

  it.each([1, 2, 3])(
    'nach %s Starts mit unlesbarer Einstellung ebenso: Eine von Hand eingetragene Stufe heißt „außerhalb“',
    (starts) => {
      for (let at = 1; at < starts; at++) started(undefined)
      const journal = started(undefined)
      expect(added()).toEqual([{ kind: 'began', unread: true }])
      expect(journal.storing(own, 'settings', {})).toEqual({ ok: true, gives: true })
      // Zweimal gemeldet, steht der Anfang nur einmal da.
      journal.stored(own)
      journal.stored(own)
      expect(added(1)).toMatchObject([
        { kind: 'granted', holder: 'client:a', way: 'settings' },
        { kind: 'blocked', holder: 'client:b', way: 'settings' },
        { kind: 'began' }
      ])
      const from = file.entries.length
      started(own)
      expect(added(from)).toEqual([])
      started({ '/u': { ...own['/u'], 'client:z': 'control' } })
      expect(added(from)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
    }
  )

  it('ließ sie sich erst beim zweiten Versuch neu schreiben, beginnt der Abgleich mit diesem', () => {
    started(undefined)
    const journal = started(undefined)
    journal.storing(own, 'settings', {})
    journal.unsaved()
    expect(added(1)).not.toContainEqual({ kind: 'began' })
    journal.storing(own, 'settings', {})
    journal.stored(own)
    expect(added().at(-1)).toEqual({ kind: 'began' })
    const from = file.entries.length
    started({ '/u': { ...own['/u'], 'client:z': 'control' } })
    expect(added(from)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
  })

  it('schrieb davor eine neuere Fassung im Journal, gilt der Abgleich ab dem neuen Schreiben wieder', () => {
    file.newerAfter = granted()
    const from = file.entries.length
    const next = { '/v': { 'client:b': 'see' } } as const
    const journal = started(undefined)
    expect(added(from)).toEqual([])
    journal.storing(next, 'settings', {})
    journal.stored(next)
    expect(added(from).at(-1)).toEqual({ kind: 'resumed' })
    const rewritten = file.entries.length
    started({ '/v': { ...next['/v'], 'client:z': 'control' } })
    expect(added(rewritten)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
  })

  it('fehlt nur der Anfang des Journals, gilt das Unbekannte als fremd, nicht als alt', () => {
    const journal = started({})
    journal.storing({ '/u': { 'client:a': 'see' } }, 'settings', {})
    // Die älteste Datei ist gelöscht.
    file.entries.shift()
    started({ '/u': { 'client:a': 'see', 'client:evil': 'control' } })
    expect(added(1)).toMatchObject([{ kind: 'granted', holder: 'client:evil', way: 'outside' }])
  })

  it.each(['~/projekt', 'projekt', 'C:\\p\\foo.'])(
    'ein Ordner, den keine Regel kennt (%s), bekommt einmal seine Zeile, nicht bei jedem Start',
    (folder) => {
      const from = granted()
      const byHand: PreGrantedAccess = { ...own, [folder]: { 'client:a': 'see' } }
      for (let at = 0; at < 3; at++) started(byHand)
      expect(added(from)).toMatchObject([{ kind: 'granted', environment: folder, way: 'outside' }])
      started(byHand).storing({ ...byHand, '/neu': { 'client:a': 'see' } }, 'settings', byHand)
      expect(added(from + 1)).toMatchObject([{ kind: 'granted', environment: '/neu', way: 'settings' }])
    }
  )

  it('schrieb eine neuere Fassung im Journal, sagt es das einmal und gleicht danach wieder ab', () => {
    const from = granted()
    file.newerAfter = from
    const found = { '/u': { ...own['/u'], 'client:z': 'control' } } as const
    started(found)
    expect(log.error).toHaveBeenCalledExactlyOnceWith('agent-api.grant-journal', 'newer-version')
    expect(added(from)).toEqual([
      { kind: 'resumed' },
      expect.objectContaining({ kind: 'granted', holder: 'client:z', level: 'control', way: 'after-newer' })
    ])
    started({ '/u': { ...found['/u'], 'client:evil': 'control' } })
    expect(added(from + 2)).toMatchObject([{ kind: 'granted', holder: 'client:evil', way: 'outside' }])
    expect(log.error).toHaveBeenCalledOnce()
    // Die neuere Fassung lief noch einmal: Wieder ist offen, was sie eintrug.
    file.newerAfter = file.entries.length
    started({ '/u': { ...found['/u'], 'client:evil': 'control' } })
    expect(added(from + 3)).toEqual([{ kind: 'resumed' }])
  })

  it('fehlt der Anfang neben kaputten Zeilen, gilt das Unbekannte als fremd, nicht als alt', () => {
    file.broken = 1
    started({ '/u': { 'client:a': 'see' } })
    expect(added()).toMatchObject([{ kind: 'granted', way: 'outside' }])
  })

  it('mit einem unlesbaren Journal gleicht er nicht ab, sagt es dem Protokoll und trägt danach nur echte Änderungen ein', () => {
    const from = granted()
    file.unreadable = true
    const fremd = { '/u': { 'client:z': 'control' } } as const
    const journal = started(fremd)
    expect(file.entries).toHaveLength(from)
    expect(log.error).toHaveBeenCalledExactlyOnceWith('agent-api.grant-journal', 'unreadable')
    file.unreadable = false
    journal.storing({ '/u': { ...fremd['/u'], 'client:y': 'see' } }, 'settings', fremd)
    expect(added(from)).toMatchObject([{ kind: 'granted', holder: 'client:y', way: 'settings' }])
  })

  it('übergeht einen Schlüssel, der kein Halter ist', () => {
    started({ '/u': { fremd: 'control' } })
    expect(added()).toEqual([{ kind: 'began' }])
  })
})

describe('lässt sich settings.json nicht speichern', () => {
  const see = { '/u': { 'client:a': 'see' } } as const
  const stored = { holder: 'client:a', environment: '/u', level: 'see', term: 'stored' }

  it('führt das Journal die Änderung zurück, und der nächste Start findet nichts Fremdes', () => {
    const journal = started({})
    expect(journal.storing(see, 'settings', {})).toEqual({ ok: true, gives: true })
    journal.unsaved()
    // Noch einmal gemeldet, ändert es nichts mehr.
    journal.unsaved()
    started({})
    expect(added(1)).toEqual([
      { kind: 'granted', ...stored, way: 'settings' },
      { kind: 'ended', ...stored, way: 'not-saved' }
    ])
  })

  it('steht nach einem Ende wieder die Stufe der Datei da, bis ein Speichern gelingt', () => {
    const journal = started({})
    journal.storing(see, 'settings', {})
    journal.stored(see)
    expect(journal.storing({}, 'window-list', see)).toEqual({ ok: true, gives: false })
    journal.unsaved()
    expect(added(2)).toEqual([
      { kind: 'ended', ...stored, way: 'window-list' },
      { kind: 'granted', ...stored, way: 'not-saved' }
    ])
    journal.storing({ '/v': { 'client:b': 'see' } }, 'settings', {})
    journal.stored({ '/v': { 'client:b': 'see' } })
    expect(added(4)).toMatchObject([
      { kind: 'ended', holder: 'client:a' },
      { kind: 'granted', holder: 'client:b' }
    ])
  })

  it('nach unlesbaren Einstellungen nennt die nächste Änderung für alles Alte deren Verlust, nicht den Nutzer', () => {
    const before = started({})
    before.storing(see, 'settings', {})
    const from = file.entries.length
    const journal = started(undefined)
    const next = { '/v': { 'client:b': 'control' } } as const
    journal.storing(next, 'settings', {})
    journal.stored(next)
    expect(added(from)).toMatchObject([
      { kind: 'ended', holder: 'client:a', way: 'settings-lost' },
      { kind: 'granted', holder: 'client:b', way: 'settings' }
    ])
    journal.storing({}, 'settings', next)
    expect(added(from + 2)).toMatchObject([{ kind: 'ended', holder: 'client:b', way: 'settings' }])
  })
})

describe('was gibt, sagt der Vergleich mit dem, was gerade gilt', () => {
  const see = { '/u': { 'client:a': 'see' } } as const
  const control = { '/u': { 'client:a': 'control' } } as const

  it.each([
    ['dieselbe', see],
    ['eine niedrigere', control]
  ])('nach unlesbaren Einstellungen bekommt %s Stufe wieder ihre Zeile', (_case, known) => {
    started({}).storing(known, 'settings', {})
    const from = file.entries.length
    const journal = started(undefined)
    expect(journal.storing(see, 'settings', {})).toEqual({ ok: true, gives: true })
    expect(added(from)).toEqual([
      { kind: 'granted', holder: 'client:a', environment: '/u', level: 'see', term: 'stored', way: 'settings' }
    ])
  })

  it('nach einem nicht gespeicherten Ende ebenso; ohne Zeile gilt sie nicht', () => {
    const journal = started({})
    journal.storing(control, 'settings', {})
    journal.stored(control)
    journal.storing({}, 'window-list', control)
    journal.unsaved()
    const from = file.entries.length
    file.failWrites = true
    for (const again of [see, control])
      expect(journal.storing(again, 'settings', {})).toEqual({ reason: 'not-recorded' })
    file.failWrites = false
    expect(journal.storing(control, 'settings', {})).toEqual({ ok: true, gives: true })
    expect(added(from)).toMatchObject([{ kind: 'granted', level: 'control', way: 'settings' }])
    // Kommt auch das nicht an, steht als Letztes da, was die Datei sagt.
    journal.unsaved()
    expect(added(from + 1)).toMatchObject([{ kind: 'granted', level: 'control', way: 'not-saved' }])
    started(control)
    expect(file.entries).toHaveLength(from + 2)
  })
})

describe('scheitert das Schreiben', () => {
  it('gilt keine neue Stufe; ein Ende wirkt, und seine Zeile kommt mit seiner Zeit vor der nächsten', () => {
    const journal = started({ '/u': { 'client:a': 'see' } })
    const from = file.entries.length
    file.failWrites = true
    expect(journal.give(running('granted', 'window-card'))).toEqual({ reason: 'not-recorded' })
    expect(journal.storing({ '/u': { 'client:a': 'control' } }, 'settings', { '/u': { 'client:a': 'see' } })).toEqual({
      reason: 'not-recorded'
    })
    now = 2_000
    expect(journal.storing({}, 'window-list', { '/u': { 'client:a': 'see' } })).toEqual({ ok: true, gives: false })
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
  it('sagt, wie viele Einträge des Ordners noch ausstehen, bis sie geschrieben sind', () => {
    const journal = started({})
    const ended = running('ended', 'window-list')
    file.failWrites = true
    journal.take(ended, { ...ended, environment: absolutePath('/v') } as GrantFact)
    expect(journal.page({ limit: 1, environment: U })).toMatchObject({ pending: 1 })
    expect(journal.page({ limit: 1 })).toMatchObject({ pending: 2 })
    file.failWrites = false
    journal.take(ended)
    expect(journal.page({ limit: 1 })).toMatchObject({ pending: 0 })
  })

  it('neueste zuerst, nur der Ordner oder jeder, und die nächste ab der Nummer', () => {
    const journal = started({})
    for (const environment of ['/u', '/v', '/u/', '/u'])
      journal.give({ ...running('granted', 'cli-grant'), environment: absolutePath(environment) } as GrantFact)
    const seqs = (page: ReturnType<typeof journal.page>) =>
      'reason' in page ? page.reason : [page.entries.map(({ seq }) => seq), page.more]
    expect(seqs(journal.page({ limit: 2, environment: U }))).toEqual([[5, 4], true])
    expect(seqs(journal.page({ limit: 2, environment: U, before: 4 }))).toEqual([[2, 1], false])
    expect(seqs(journal.page({ limit: 9 }))).toEqual([[5, 4, 3, 2, 1], false])
    expect(journal.page({ limit: 1 })).toMatchObject({ began: 1_000, unreadable: 0, newer: false })
    file.newerAfter = 1
    expect(journal.page({ limit: 1 })).toMatchObject({ newer: true })
    file.unreadable = true
    expect(journal.page({ limit: 1 })).toEqual({ reason: 'journal-unreadable' })
  })
})
