/** Die alten Dateien sind die Sicherung. Der zweite Start schreibt keine neue Fassung. */
import { expect, it, vi } from 'vitest'
import legacy from '@fixtures/session-register/legacy.json'
import { memoryAppData } from '@tests/fakes/app-data'
import { jsonProfile } from '@src/main/adapters/app-data/profile'
import { createSessionRegister } from '@src/main/sessions'
import { absolutePath } from '@src/shared/brands'
import { sid } from '@tests/fakes/session-id'
import { APP_FILES } from '@src/main/ports/app-data'

it('erhält alle fünf Bezüge und die alten Dateien', async () => {
  const { appData, files } = memoryAppData(legacy)
  const log = { error: vi.fn() }
  const profile = jsonProfile(appData, log, 'posix')
  const book = createSessionRegister(profile.sessionRegister, log)
  const environment = absolutePath('/project')
  const row = book.start({
    kind: 'terminal',
    holder: 'core',
    place: { cwd: environment, environment },
    provider: 'codex',
    handle: sid('local')
  })
  expect(row.origin).toEqual({ automatic: true, startedFrom: 'parent', epics: ['epic-1'] })
  expect(row.backend).toMatchObject({ account: legacy['session-accounts.json'].local, handles: ['local', 'remote'] })
  expect(book.get(sid('remote'))).toBe(row)
  await Promise.resolve()
  const saved = structuredClone(files.get(APP_FILES.sessionRegister))
  const again = jsonProfile(appData, log, 'posix')
  expect(files.get(APP_FILES.sessionRegister)).toEqual(saved)
  expect(again.origins.startedFrom.pairs()).toEqual({ local: 'parent' })
  expect(again.origins.automatic.ids()).toContain('local')
  expect(again.bindings.load()).toEqual({ value: [['local', legacy['direct-aliases.json'].local]] })
  again.origins.automatic.add(sid('other'))
  for (const [file, value] of Object.entries(legacy)) expect(new Map<string, unknown>(files).get(file)).toEqual(value)
})

it('übernimmt nach der Rückkehr zur Vorversion nur die fehlenden Verweise', () => {
  const { appData } = memoryAppData(legacy)
  const log = { error: vi.fn() }
  const first = jsonProfile(appData, log, 'posix')
  first.origins.startedFrom.add({ neu: sid('neuer') })
  appData.setKey(APP_FILES.startedFrom, 'alt', 'alter')
  appData.setKey(APP_FILES.startedFrom, 'neu', 'veraltet')
  const next = jsonProfile(appData, log, 'posix')
  expect(next.origins.startedFrom.pairs()).toEqual({ local: 'parent', alt: 'alter', neu: 'neuer' })
})
