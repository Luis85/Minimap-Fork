import { memoryFiles } from '@tests/fakes/memory-files'
/**
 * Der Schreiber von `agentApiAccess` (agenten-zugriff/45), wenn eine Änderung zugleich hebt und beendet und die Hebung
 * scheitert: Was sie nimmt, wirkt trotzdem. Kein Weg der Oberfläche ändert mehrere Halter auf einmal, seit der allgemeine
 * Kanal der Einstellungen keinen Zugriff mehr setzt (agenten-zugriff/44); die Regel gilt für jeden künftigen.
 */
import { expect, it, onTestFinished, vi } from 'vitest'
import { createGrantJournal, type PreGrantedAccess } from '@src/main/agent-api'
import { accessWriter, composeAccess } from '@src/main/app/access-parts'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { recordingEvents } from '@tests/fakes/event-sink'
import { clientId, U } from '@tests/support/agent-api-example'

const before: PreGrantedAccess = { '/u': { 'client:a': 'see', 'client:b': 'see', 'client:c': 'control' } }
const next: PreGrantedAccess = { '/u': { 'client:a': 'control', 'client:c': 'view' } }
const left = { '/u': { 'client:a': 'see', 'client:c': 'view' } }

function setup(saves: boolean) {
  const file = memoryGrantJournalFile()
  const journal = createGrantJournal({ file, now: () => 7, platform: 'posix', log: { error: vi.fn() } })
  journal.start(before)
  let access = before
  const settings = {
    get: () => access,
    setAtGate: (_key: string, value: PreGrantedAccess) => void (access = value),
    onSet: () => () => {},
    isSaved: () => saves
  }
  const write = accessWriter({ settings: settings as never, journal }, 'posix')
  return { file, journal, write, access: () => access }
}

it('an settings.json: Das Ende und die Senkung wirken trotzdem', () => {
  const { write, access } = setup(false)
  expect(write(next)).toEqual({ reason: 'not-saved' })
  expect(access()).toEqual(left)
})

it('am Journal: ebenso, und die Zeilen dafür kommen nach', () => {
  const { file, journal, write, access } = setup(true)
  file.failWrites = true
  expect(write(next)).toEqual({ reason: 'not-recorded' })
  expect(access()).toEqual(left)
  file.failWrites = false
  const from = file.entries.length
  journal.give({ kind: 'token-created', holder: 'client:neu', environment: U, way: 'window-token', name: 'Neu' })
  expect(file.entries.slice(from)).toMatchObject([
    { kind: 'ended', holder: 'client:b', way: 'settings' },
    { kind: 'lowered', holder: 'client:c', level: 'view', way: 'settings' },
    { kind: 'token-created' }
  ])
})

it('nennt der Einstellung immer den Stand, aus dem die Änderung entstand: Was die Datei mehr weiß, bleibt (app-rahmen/133)', () => {
  const setAtGate = vi.fn()
  const settings = {
    get: () => ({ '/u': { 'client:x': 'off' } }),
    setAtGate,
    onSet: () => () => {},
    isSaved: () => false
  }
  const journal = createGrantJournal({ file: memoryGrantJournalFile(), now: () => 7, platform: 'posix', log: { error: vi.fn() } }) // prettier-ignore
  const access: PreGrantedAccess = { '/u': { 'client:neu': 'see' } }
  // Beim Lesen davor war die Datei noch gesperrt: Gesehen hat der Schreiber nichts.
  expect(accessWriter({ settings: settings as never, journal }, 'posix')(access, 'settings', {}, {})).toEqual({
    reason: 'not-saved'
  })
  expect(setAtGate.mock.calls).toEqual([
    ['agentApiAccess', access, {}],
    ['agentApiAccess', {}, access]
  ])
})

it('bleibt dabei in einem Ordner nichts, behält er einen leeren Eintrag, sonst erbte ein Worktree wieder (app-rahmen/133)', () => {
  const { write, access } = setup(false)
  expect(write({ '/u': { 'client:neu': 'see' }, '/leer': {} })).toEqual({ reason: 'not-saved' })
  expect(access()).toEqual({ '/u': {}, '/leer': {} })
})

it.each(['view', 'control'] as const)(
  'steht nach „Beenden“ wieder „Steuern“ in der Einstellung, gilt es nicht; „%s“ vorab erteilt braucht seine eigene Zeile',
  (level) => {
    // Über das Fenster geht das seit agenten-zugriff/44 nicht mehr; hier schreibt etwas anderes im Hauptprozess.
    const file = memoryGrantJournalFile()
    const journal = createGrantJournal({ file, now: () => 7, platform: 'posix', log: { error: vi.fn() } })
    let stored: PreGrantedAccess = {}
    const listeners: ((key: string) => void)[] = []
    const settings = {
      get: () => stored,
      setAtGate(key: string, value: PreGrantedAccess) {
        stored = value
        for (const listener of listeners) listener(key)
      },
      onSet: (listener: (key: string) => void) => (listeners.push(listener), () => {})
    }
    const { access } = composeAccess({
      events: recordingEvents(),
      platform: 'linux',
      settings: settings as never,
      files: memoryFiles({}),
      registry: { pages: () => [], environmentOf: () => null },
      own: (resource) => (onTestFinished(() => resource.dispose()), resource),
      journal
    })
    const holder = { kind: 'client', clientId } as const
    access.preGrant(holder, U, 'see', 'settings')
    access.revoke(holder, U, 'window-list')
    settings.setAtGate('agentApiAccess', { [U]: { [`client:${clientId}`]: 'control' } })
    expect(access.overview(U).grants).toEqual([])
    file.failWrites = true
    expect(access.preGrant(holder, U, level, 'settings')).toEqual({ reason: 'not-recorded' })
    expect(access.overview(U).grants).toEqual([])
    file.failWrites = false
    const from = file.entries.length
    expect(access.preGrant(holder, U, level, 'settings')).toEqual({ ok: true })
    expect(file.entries.slice(from)).toMatchObject([{ kind: 'granted', level, term: 'stored', way: 'settings' }])
    expect(access.overview(U).grants).toMatchObject([{ level, preGranted: true }])
  }
)
