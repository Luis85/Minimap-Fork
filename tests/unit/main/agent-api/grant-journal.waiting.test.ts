/**
 * Worauf das Journal der Erteilungen nach einem Start noch wartet (agenten-zugriff/45, M2-81): Einstellungen, Zeilen einer
 * neueren Fassung oder das Journal selbst waren beim Start nicht zu lesen. Kannte Minimap die Einstellungen einmal, heißt
 * eine unbekannte Stufe danach „außerhalb“.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGrantJournal, type PreGrantedAccess } from '@src/main/agent-api'
import type { GrantFact } from '@src/shared/agent-api/grant-journal'
import { absolutePath } from '@src/shared/brands'
import { memoryGrantJournalFile, type MemoryGrantJournalFile } from '@tests/fakes/grant-journal'

const see = { '/u': { 'client:a': 'see' } } as const
let file: MemoryGrantJournalFile
beforeEach(() => void (file = memoryGrantJournalFile()))

/** Ein neuer Lauf über derselben Datei; `access` ist, was `agentApiAccess` beim Start sagt. */
function started(access: PreGrantedAccess | undefined) {
  const journal = createGrantJournal({ file, now: () => 1_000, platform: 'posix', log: { error: vi.fn() } })
  journal.start(access)
  return journal
}
const added = (from: number) => file.entries.slice(from)

describe('nach einem Start mit unlesbarer Einstellung und Zeilen einer neueren Fassung', () => {
  const byHand = { '/u': { ...see['/u'], 'client:z': 'control' } } as const

  it('gilt der Abgleich ab dem ersten lesbaren Start: Eine von Hand eingetragene Stufe heißt „außerhalb“', () => {
    started(undefined)
    file.newerAfter = file.entries.length
    started(see)
    expect(added(1)).toMatchObject([{ kind: 'resumed' }, { kind: 'granted', holder: 'client:a', way: 'after-newer' }])
    started(see)
    expect(added(3)).toEqual([])
    started(byHand)
    expect(added(3)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
  })

  it('ebenso, wenn Minimap die wieder unlesbare Einstellung neu schrieb', () => {
    started(undefined)
    file.newerAfter = file.entries.length
    const journal = started(undefined)
    journal.storing(see, 'settings', {})
    journal.stored(see)
    expect(added(1)).toMatchObject([{ kind: 'granted', holder: 'client:a', way: 'settings' }, { kind: 'resumed' }])
    started(byHand)
    expect(added(3)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
  })
})

describe('war das Journal beim Start nur kurz nicht lesbar, holt das nächste Schreiben nach, worauf es noch wartet', () => {
  const began = { kind: 'began' }
  const mine = { kind: 'granted', holder: 'client:a', way: 'settings' }

  /** Ein Start, bei dem sich das Journal nicht lesen lässt; danach geht es wieder. */
  function startedBlind(access: PreGrantedAccess | undefined) {
    file.unreadable = true
    const journal = started(access)
    file.unreadable = false
    return journal
  }

  it.each([
    ['unlesbarer', undefined],
    ['lesbarer', {}]
  ])('auf den ersten Stand, mit %s Einstellung: Danach heißt eine von Hand „außerhalb“', (_case, access) => {
    started(undefined)
    const journal = startedBlind(access)
    journal.storing(see, 'settings', {})
    journal.stored(see)
    journal.stored(see)
    expect(added(1)).toMatchObject([mine, began])
    started({ '/u': { ...see['/u'], 'client:z': 'control' } })
    expect(added(3)).toMatchObject([{ kind: 'granted', holder: 'client:z', way: 'outside' }])
  })

  it('und nimmt dabei auf, was bei diesem Start schon galt, nicht als fremd', () => {
    started(undefined)
    const old = { '/v': { 'client:old': 'see' } } as const
    const journal = startedBlind(old)
    journal.storing({ ...old, ...see }, 'settings', old)
    journal.stored({ ...old, ...see })
    expect(added(1)).toMatchObject([mine, began, { kind: 'granted', holder: 'client:old', way: 'before-journal' }])
    started({ ...old, ...see })
    expect(added(4)).toEqual([])
  })

  it('auf den Stand nach einer neueren Fassung; was mit der Einstellung verloren ging, heißt so', () => {
    started({}).storing({ '/v': { 'client:old': 'see' } }, 'settings', {})
    file.newerAfter = file.entries.length
    const journal = startedBlind(undefined)
    journal.storing(see, 'settings', {})
    journal.stored(see)
    expect(added(2)).toMatchObject([
      mine,
      { kind: 'resumed' },
      { kind: 'ended', holder: 'client:old', way: 'settings-lost' }
    ])
    started(see)
    expect(added(5)).toEqual([])
  })

  it('auch erst, wenn es sich beim Schreiben wieder lesen lässt; was noch aussteht, zählt mit', () => {
    started(undefined)
    const old = { '/v': { 'client:old': 'see' } } as const
    const at = { holder: 'client:a', environment: absolutePath('/u') }
    const expired: GrantFact = { kind: 'ended', ...at, level: 'see', term: '1h', way: 'expired' }
    file.unreadable = true
    const journal = started(old)
    journal.storing({}, 'window-list', old)
    journal.stored({})
    file.unreadable = false
    file.failWrites = true
    journal.stored({})
    file.failWrites = false
    journal.take(expired)
    expect(added(1)).toMatchObject([{ kind: 'ended', holder: 'client:old', way: 'window-list' }, began, expired])
  })
})
