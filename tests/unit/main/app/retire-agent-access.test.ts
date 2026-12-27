import { expect, it, vi } from 'vitest'
import { createGrantJournal } from '@src/main/agent-api'
import { composeAccess } from '@src/main/app/access-parts'
import { APP_FILES, type AppData } from '@src/main/ports/app-data'
import { recordingEvents } from '@tests/fakes/event-sink'
import { memoryGrantJournalFile } from '@tests/fakes/grant-journal'
import { memoryFiles } from '@tests/fakes/memory-files'
import { settingsProfile } from '@tests/unit/main/settings/settings-profile.testutil'

const backup = APP_FILES.beforeAgentActivations
const folders = APP_FILES.folderSettings
const key = 'agentApiAccess'
const retained = { 'agent:minimap': 'control', 'client:reviewer': 'off', 'client:second': 'see' }
const old = {
  '/main': { ...retained, 'agent:reviewer': 'control' },
  '/linked': { 'agent:helper': 'off' }
}
const clean = { '/main': retained, '/linked': {} }

function boot(profile: ReturnType<typeof settingsProfile>, change?: (data: AppData) => AppData) {
  const settings = profile.start(change)
  const file = memoryGrantJournalFile()
  const { access } = composeAccess({
    events: recordingEvents('test', () => 1),
    platform: 'linux',
    settings,
    files: memoryFiles({}),
    registry: { pages: () => [], environmentOf: () => null },
    own: (resource) => resource,
    journal: createGrantJournal({ file, now: () => 1, platform: 'posix', log: { error: vi.fn() } })
  })
  access.dispose()
  return { settings, entries: file.entries }
}

it('sichert den Stand nach Umzug 3 und entfernt nur die Profil-Agenten einmalig über das Tor', () => {
  const profile = settingsProfile()
  profile.write(APP_FILES.settings, { [key]: old })
  profile.write(folders, { '/main': { 'other.value': 'bleibt' }, '/else': { 'one.key': 3 } })
  const { settings, entries } = boot(profile)
  expect(settings.get(key)).toEqual(clean)
  expect(entries).toContainEqual(expect.objectContaining({ kind: 'ended', holder: 'agent:reviewer' }))
  expect(profile.json(backup)).toMatchObject({
    '/main': { 'core.agentApiAccess': old['/main'], 'other.value': 'bleibt' },
    '/linked': { 'core.agentApiAccess': old['/linked'] },
    '/else': { 'one.key': 3 }
  })
  expect(profile.json(folders)).toMatchObject({ '/main': { 'other.value': 'bleibt' }, '/else': { 'one.key': 3 } })
  expect(profile.json(APP_FILES.settings)).toEqual({ [key]: old })
  expect(settings.layer.hasMoved(6, 'folders')).toBe(true)
  expect(boot(profile).settings.get(key)).toEqual(clean)

  // Ein später hinzugekommener Eintrag ist kein Altbestand. Weder er noch die Sicherung werden erneut geschrieben.
  const after = profile.json(folders)
  const newer = { 'core.agentApiAccess': { 'agent:later': 'view' } }
  profile.write(folders, { ...after, '/later': newer })
  const saved = profile.files()
  expect(boot(profile).settings.get(key)).toEqual({ ...clean, '/later': newer['core.agentApiAccess'] })
  expect(profile.files()).toEqual(saved)
})

it('lässt alte Zugriffe ohne Sicherung unverändert und versucht es beim nächsten Start nochmals', () => {
  const profile = settingsProfile()
  profile.write(APP_FILES.settings, { [key]: old })
  const { settings } = boot(profile, (data) => ({
    ...data,
    update: (file, ...args) => (file === backup ? { ok: false, reason: 'io' } : data.update(file, ...args))
  }))
  expect(settings.get(key)).toEqual(old)
  expect(settings.layer.hasMoved(6, 'folders')).toBe(false)
  expect(profile.files()).not.toHaveProperty([backup])
  expect(boot(profile).settings.get(key)).toEqual(clean)
})

it('bewahrt nach einem Teilfehler die erste Sicherung und bereinigt beim nächsten Start den Rest', () => {
  const profile = settingsProfile()
  profile.write(APP_FILES.settings, { [key]: old })
  profile.start()
  const before = profile.json(folders)
  let secured = false
  let writes = 0
  const { settings } = boot(profile, (data) => ({
    ...data,
    update(file, ...args) {
      if (file === backup) secured = true
      else if (file === folders && secured && ++writes === 2) return { ok: false, reason: 'io' }
      return data.update(file, ...args)
    }
  }))
  expect(settings.layer.hasMoved(6, 'folders')).toBe(false)
  expect(profile.json(backup)).toEqual(before)
  expect(boot(profile).settings.get(key)).toEqual(clean)
  expect(profile.json(backup)).toEqual(before)
})

it('ändert eine unlesbare oder neuere Datei der Ordnerwerte nicht', () => {
  for (const content of ['{', { version: 999999, '/main': { 'core.agentApiAccess': old['/main'] } }]) {
    const profile = settingsProfile()
    profile.write(folders, content)
    const previous = profile.files()[folders]
    boot(profile)
    expect(profile.files()[folders]).toEqual(previous)
    expect(profile.files()).not.toHaveProperty([backup])
  }
})

it('überschreibt eine unpassende Sicherung nicht und entfernt keine ungesicherten Zugriffe', () => {
  const profile = settingsProfile()
  profile.write(APP_FILES.settings, { [key]: old })
  const other = { '/main': { 'core.agentApiAccess': { 'agent:reviewer': 'view' } } }
  profile.write(backup, other)
  const { settings } = boot(profile)
  expect(settings.get(key)).toEqual(old)
  expect(settings.layer.hasMoved(6, 'folders')).toBe(false)
  expect(profile.json(backup)).toEqual(other)
})

it('erkennt unter Windows dieselbe Sicherung bei anderer Schreibweise des Ordners', () => {
  const profile = settingsProfile({
    paths: 'win32',
    worktrees: { realPath: () => 'C:/Projekt', linkOf: () => ({ kind: 'own' }), worktreesOf: () => [] }
  })
  profile.write(APP_FILES.settings, { [key]: { 'C:/projekt': old['/main'] } })
  expect(boot(profile).settings.get(key)).toEqual({ 'C:/Projekt': retained })
})
