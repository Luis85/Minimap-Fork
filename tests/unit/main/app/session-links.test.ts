/** Die alten Dateien sind die Sicherung. Der zweite Start schreibt keine neue Fassung. */
import providers from '@fixtures/session-register/providers.json'
import type { Session } from '@src/shared/session'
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

it('liest die externe Anbieterliste mit lokaler Codex-Kennung und erhält alle Verweise nach dem Neustart', () => {
  const { appData } = memoryAppData(legacy)
  const log = { error: vi.fn() }
  const open = () => createSessionRegister(jsonProfile(appData, log, 'posix').sessionRegister, log)
  const book = open()
  for (const raw of providers) book.project(absolutePath('/project'), { ...raw, id: sid(raw.id) } as Session)
  expect(book.snapshot().records.map((row) => [row.backend.provider, row.holder, row.lifecycle, row.activity])).toEqual(
    [
      ['claude', 'external', 'live', 'running'],
      ['codex', 'external', 'live', 'free'],
      ['gemini', 'external', 'ended', 'free']
    ]
  )
  book.shutdown()
  const restored = open()
  const local = restored.get(sid('local'))
  expect(restored.get(sid('remote'))).toBe(local)
  expect(local?.backend).toMatchObject({ catalogueId: 'local', account: legacy['session-accounts.json'].local })
  expect(local?.origin).toMatchObject({ automatic: true, startedFrom: 'parent', epics: ['epic-1'] })
})

it('bewahrt beim Schreiben, was eine andere Fassung in die alten Tabellen schrieb, und sammelt nichts an (sessions/102)', () => {
  const { appData, files } = memoryAppData({
    'automatic-sessions.json': { ids: ['alt', { id: 'früher' }] },
    'epic-sessions.json': { '/project': { 'epic-1': ['alt', { id: 'früher' }] } },
    [APP_FILES.sessionRegister]: {
      format: 1,
      links: {
        'automatic-sessions.json': { ids: ['a', { id: 'b' }], neu: 1 },
        'epic-sessions.json': { '/project': { 'epic-1': ['a', { id: 'b' }], 'epic-2': { rows: [] }, '%': 3 }, '/x': 7 },
        'started-from.json': { kind: 'elternteil', form: { parent: 'p' } },
        'session-accounts.json': { a: 'codex', form: { account: 'x' } },
        'direct-aliases.json': { form: { conversation: 7 } },
        'neue-tabelle.json': { a: 1 }
      }
    }
  })
  const log = { error: vi.fn() }
  const root = absolutePath('/project')
  for (const id of ['eins', 'zwei', 'zwei']) {
    const profile = jsonProfile(appData, log, 'posix')
    profile.origins.automatic.add(sid(id))
    profile.origins.startedFrom.add({ [id]: sid('kind') })
    profile.bindings.accounts.insert(sid(id), 'codex')
    profile.costs.epics.link(root, 'epic-1', sid(id))
    // Eine Liste in unbekannter Form überschreibt niemand.
    profile.costs.epics.link(root, 'epic-2', sid(id))
    profile.bindings.insert(sid(id), { instanceId: 'codex', conversation: sid(`c-${id}`) })
  }
  const { links } = files.get(APP_FILES.sessionRegister) as { links: object }
  expect(links).toEqual({
    'automatic-sessions.json': { neu: 1, ids: ['alt', { id: 'früher' }, { id: 'b' }, 'a', 'eins', 'zwei'] },
    'epic-sessions.json': {
      '/project': {
        'epic-1': ['alt', { id: 'früher' }, { id: 'b' }, 'a', 'eins', 'zwei'],
        'epic-2': { rows: [] },
        '%': 3
      },
      '/x': 7
    },
    'started-from.json': { kind: 'elternteil', form: { parent: 'p' }, eins: 'kind', zwei: 'kind' },
    'session-accounts.json': { a: 'codex', form: { account: 'x' }, eins: 'codex', zwei: 'codex' },
    'direct-aliases.json': {
      form: { conversation: 7 },
      eins: { instanceId: 'codex', conversation: 'c-eins' },
      zwei: { instanceId: 'codex', conversation: 'c-zwei' }
    },
    'neue-tabelle.json': { a: 1 }
  })
})
