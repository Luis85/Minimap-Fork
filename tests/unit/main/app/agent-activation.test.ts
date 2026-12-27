import { readFileSync } from 'node:fs'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { createAgentActivations } from '@src/main/agents'
import { composeActivations } from '@src/main/app/agent-activation-parts'
import { agentIdSchema } from '@src/shared/agent-api/caller'
import { absolutePath, entryPath } from '@src/shared/brands'
import { memoryFiles } from '@tests/fakes/memory-files'

const environment = absolutePath('/repo')
const owner = { kind: 'owner', environment } as const
const agentId = v.parse(agentIdSchema, 'helper')
const file = entryPath('.minimap/agents/helper/profile.md')
const profile = readFileSync('fixtures/agents/project/profile.md', 'utf8').replace(
  'schema_version: 2',
  'schema_version: 2\nagent_api_access: see'
)
const caller = { kind: 'minimap-agent', agentId, environment } as const
const question = { caller, environment, required: 'see', pageIncluded: true } as const

function setup(source = profile) {
  const files = memoryFiles({ [file]: source })
  let raw: unknown
  const store = createAgentActivations({
    key: (root) => root,
    read: () => ({ ok: true, value: raw }),
    update: (_, change) => {
      const next = change(raw)
      if (!next) return { ok: false, reason: 'unchanged' }
      raw = next
      return { ok: true }
    }
  })
  const give = vi.fn<() => { ok: true } | { reason: 'not-recorded' }>(() => ({ ok: true }))
  const take = vi.fn()
  const start = () => composeActivations({ files, store, journal: { give, take }, platform: 'posix', changed: vi.fn() })
  return { start, files, give, take, api: start() }
}

it('prüft vor dem Speichern die Vorschau neu und erteilt nie ohne Journal', async () => {
  const { api, files, give } = setup()
  const shown = await api.preview(owner, agentId)
  expect(shown).toMatchObject({ requested: 'see', effective: 'view', profile })
  const activate = () => api.activate(owner, agentId, shown!.revision, 'control')
  await files.writeText(environment, file, profile + 'neu', 'any')
  expect(await activate()).toEqual({ reason: 'profile-changed' })
  expect(give).not.toHaveBeenCalled()
  await files.writeText(environment, file, profile, 'any')
  give.mockReturnValueOnce({ reason: 'not-recorded' })
  expect(await activate()).toEqual({ reason: 'not-recorded' })
  expect(await api.definitions(environment)).toEqual([])
})

it('bindet jede Erteilung an den geprüften Aufruf, die Wunschstufe und den Ordner', async () => {
  const { api, give, take } = setup()
  const shown = await api.preview(owner, agentId)
  const agentRevision = shown!.revision
  expect(await api.activate(owner, agentId, agentRevision, 'control')).toEqual({ ok: true })
  expect(give).toHaveBeenCalledWith({ kind: 'agent-activated', environment, holder: 'agent:helper', level: 'see' })
  const session = { ...question, caller: { ...caller, agentRevision } }
  expect(api.check(question)).toMatchObject({ reason: 'no-access', askable: false })
  expect(api.check(session)).toEqual({ ok: true, level: 'see' })
  expect(api.check({ ...session, pageIncluded: false })).toMatchObject({ reason: 'no-access' })
  expect(api.check({ ...session, required: 'control' })).toMatchObject({ reason: 'no-access' })
  expect(api.check({ ...session, environment: absolutePath('/other') })).toMatchObject({ reason: 'outside-scope' })
  expect(api.revoke(owner, agentId)).toEqual({ ok: true })
  expect(take).toHaveBeenCalledWith({ kind: 'agent-deactivated', environment, holder: 'agent:helper' })
  expect(api.check(session)).toMatchObject({ reason: 'no-access' })
})

it('sperrt nach einem Profilwechsel auch bei Rückkehr zum alten Inhalt über den Neustart hinweg', async () => {
  const { api, files, start } = setup()
  const shown = await api.preview(owner, agentId)
  const agentRevision = shown!.revision
  await api.activate(owner, agentId, agentRevision, 'see')
  const session = { ...question, caller: { ...caller, agentRevision } }
  await files.writeText(environment, file, profile + 'geändert', 'any')
  await api.prepare(environment, agentId)
  expect(api.check(session)).toMatchObject({ reason: 'no-access' })
  await files.writeText(environment, file, profile, 'any')
  const reopened = start()
  expect(await reopened.definitions(environment)).toEqual([])
  expect(await reopened.activate(owner, agentId, agentRevision, 'view')).toEqual({ ok: true })
  expect(await reopened.definitions(environment)).toHaveLength(1)
  expect(reopened.check(session)).toMatchObject({ reason: 'no-access' })
})

it('startet für ein Postfach kein Modell und übernimmt nach einem Wechsel des Anbieters keine Rechte', async () => {
  const mailbox = profile
    .replace('provider: codex', 'provider: mailbox')
    .replace('activation: addressed', 'activation: mailbox')
  const { api, files, start } = setup(mailbox)
  expect(await api.preview(owner, agentId)).toBeUndefined()
  expect(await api.definitions(environment)).toEqual([])
  await files.writeText(environment, file, profile, 'any')
  expect(await api.definitions(environment)).toEqual([])
  const shown = await api.preview(owner, agentId)
  expect(await api.activate(owner, agentId, shown!.revision, 'see')).toEqual({ ok: true })
  expect(await api.definitions(environment)).toHaveLength(1)
  await files.writeText(environment, file, mailbox, 'any')
  expect(await start().definitions(environment)).toEqual([])
  await files.writeText(environment, file, profile, 'any')
  expect(await start().definitions(environment)).toEqual([])
})
