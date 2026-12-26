/**
 * Der Schreiber von `agentApiAccess` (agenten-zugriff/45), wenn eine Änderung zugleich hebt und beendet und die Hebung
 * scheitert: Was sie nimmt, wirkt trotzdem. Kein Weg der Oberfläche ändert mehrere Halter auf einmal, seit der allgemeine
 * Kanal der Einstellungen keinen Zugriff mehr setzt (agenten-zugriff/44); die Regel gilt für jeden künftigen.
 */
import { expect, it, vi } from 'vitest'
import { createGrantJournal, type PreGrantedAccess } from '@src/main/agent-api'
import { accessWriter } from '@src/main/app/access-parts'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { U } from '@tests/support/agent-api-example'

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
    set: (_key: string, value: PreGrantedAccess) => void (access = value),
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
