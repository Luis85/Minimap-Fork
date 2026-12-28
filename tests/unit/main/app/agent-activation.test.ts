import { readFileSync } from 'node:fs'
import * as v from 'valibot'
import { expect, it, vi } from 'vitest'
import { callerScope, createAgentApiGate, type AccessRegister } from '@src/main/agent-api'
import { deferred } from '@tests/support/deferred'
import { counterStream } from '@tests/fakes/agent-stream'
import { follow, peek } from '@tests/support/agent-api-example'
import { createAgentActivations } from '@src/main/agents'
import { composeActivations } from '@src/main/app/agent-activation-parts'
import { readProfileFile } from '@src/shared/agent-profiles/read'
import { agentIdSchema } from '@src/shared/agent-api/caller'
import { absolutePath, entryPath } from '@src/shared/brands'
import { folderKey, type PathPlatform } from '@src/shared/path-containment'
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

function setup(source = profile, platform: PathPlatform = 'posix') {
  const files = memoryFiles({ [file]: source })
  let raw: Record<string, unknown> | undefined
  const store = createAgentActivations({
    key: (root) => folderKey(root, platform),
    read: () => ({ ok: true, value: raw }),
    update: (_, change) => {
      const next = change(raw)
      if (!next) return { ok: false, reason: 'unchanged' }
      raw = v.parse(v.record(v.string(), v.unknown()), next)
      return { ok: true }
    }
  })
  const give = vi.fn<() => { ok: true } | { reason: 'not-recorded' }>(() => ({ ok: true }))
  const take = vi.fn()
  const start = () => composeActivations({ files, store, journal: { give, take }, platform, changed: vi.fn() })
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

it('sperrt eine bereits erteilte Aktivierung auch beim Ablehnen einer veralteten Vorschau', async () => {
  const { api, files, start } = setup()
  const shown = await api.preview(owner, agentId)
  const activate = () => api.activate(owner, agentId, shown!.revision, 'see')
  expect(await activate()).toEqual({ ok: true })
  await files.writeText(environment, file, profile + 'neu', 'any')
  expect(await activate()).toEqual({ reason: 'profile-changed' })
  await files.writeText(environment, file, profile, 'any')
  expect(await start().definitions(environment)).toEqual([])
})

it('lässt nach dem Neustart auch eine Erteilung ohne Projektdatei widerrufen', async () => {
  const { api, files, start } = setup()
  const shown = await api.preview(owner, agentId)
  await api.activate(owner, agentId, shown!.revision, 'see')
  await files.remove(environment, file)
  expect(await api.definitions(environment)).toEqual([])
  const reopened = start()
  const revokeOnly = { state: 'changed', effective: 'view', canActivate: false, canRevoke: true }
  expect(reopened.withRevocable(environment, [])).toMatchObject([
    { id: agentId, project: 'profile-invalid', status: 'inactive', activation: revokeOnly }
  ])
  const other = { id: agentId, name: 'Mitgeliefert', status: 'inactive', brain: false } as const
  expect(reopened.withRevocable(environment, [other])).toEqual([{ ...other, activation: revokeOnly }])
  expect(reopened.revoke(owner, agentId)).toEqual({ ok: true })
  expect(start().withRevocable(environment, [])).toEqual([])
})

async function atGate(changeAt: 'scope' | 'run' | 'revoke' | 'open' | 'delivery') {
  const { api, files } = setup()
  const shown = await api.preview(owner, agentId)
  const agentRevision = shown!.revision
  await api.activate(owner, agentId, agentRevision, 'see')
  const change = () => files.writeText(environment, file, profile + 'neu', 'any')
  const check: AccessRegister['check'] = (asked) => api.check(asked) ?? { reason: 'no-access', askable: false }
  const source = counterStream()
  const run = vi.fn(async () => {
    if (changeAt === 'run') await change()
    if (changeAt === 'revoke') api.revoke(owner, agentId)
    return { ok: true, value: { width: 3 } } as const
  })
  const scope = vi.fn(async () => {
    if (changeAt === 'scope') await change()
    return callerScope({ caller })
  })
  const ask = vi.fn(check)
  const inspect = vi.fn(check)
  const gate = createAgentApiGate({
    operations: [{ ...peek, effect: 'read' }, follow] as const,
    access: { prepare: api.prepare, check: ask, peek: inspect, onChange: () => ({ dispose() {} }) },
    handlers: {
      'demo.peek': { scope, run },
      'demo.follow': {
        scope: callerScope,
        async open() {
          if (changeAt === 'open') await change()
          return source
        }
      }
    }
  })
  return {
    gate,
    run,
    source,
    change,
    scope,
    ask,
    inspect,
    request: { caller: { ...caller, agentRevision }, input: {} }
  }
}

it('prüft nach der Bestimmung des Ziels erneut, bevor der Handler läuft', async () => {
  const { gate, run, request } = await atGate('scope')
  expect(await gate.answer({ ...request, operation: 'demo.peek' })).toMatchObject({ reason: 'no-access' })
  expect(run).not.toHaveBeenCalled()
})

it('liefert das Leseergebnis bei gültiger Freigabe ohne weitere Anfrage', async () => {
  const { gate, request, run, scope, ask, inspect } = await atGate('delivery')
  expect(await gate.answer({ ...request, operation: 'demo.peek' })).toEqual({ ok: true, value: { width: 3 } })
  expect(run).toHaveBeenCalledTimes(1)
  expect(scope).toHaveBeenCalledTimes(1)
  expect(ask).toHaveBeenCalledTimes(1)
  expect(inspect).toHaveBeenCalledExactlyOnceWith(ask.mock.calls[0]![0])
})

it.each(['run', 'revoke'] as const)('verwirft die Antwort nach einer Änderung beim Lesen (%s)', async (when) => {
  const { gate, run, request, scope, ask, inspect } = await atGate(when)
  expect(await gate.answer({ ...request, operation: 'demo.peek' })).toEqual({ reason: 'no-access' })
  expect(run).toHaveBeenCalledTimes(1)
  expect(scope).toHaveBeenCalledTimes(1)
  expect(ask).toHaveBeenCalledTimes(1)
  expect(inspect).toHaveBeenCalledExactlyOnceWith(ask.mock.calls[0]![0])
})

it('schließt einen Strom bei Profilwechsel während des Öffnens', async () => {
  const { gate, request, source } = await atGate('open')
  expect(await gate.subscribe({ ...request, operation: 'demo.follow' })).toMatchObject({ reason: 'no-access' })
  expect(source.subscribers()).toBe(0)
})

it('liefert nach einem Profilwechsel auch eine gepufferte Änderung nicht mehr aus', async () => {
  const { gate, request, source, change } = await atGate('delivery')
  const stream = await gate.subscribe({ ...request, operation: 'demo.follow' })
  if ('reason' in stream) throw Error(stream.reason)
  const lines = stream[Symbol.asyncIterator]()
  expect(await lines.next()).toMatchObject({ value: { snapshot: { count: 0 } } })
  source.add(42)
  await change()
  expect(await lines.next()).toMatchObject({ value: { reason: 'no-access' } })
  expect(source.subscribers()).toBe(0)
})

it.each(['Widerruf', 'Senkung'])('überholt keinen späteren Beschluss im zweiten Fenster (%s)', async (action) => {
  const { api, files, give, start } = setup(profile, 'win32')
  const first = { ...owner, environment: absolutePath('C:\\Projekt') }
  const second = { ...owner, environment: absolutePath('c:/projekt') }
  const shown = await api.preview(first, agentId)
  const revision = shown!.revision
  expect(await api.activate(first, agentId, revision, 'see')).toEqual({ ok: true })

  const entered = deferred<void>()
  const resume = deferred<void>()
  const read = files.readText
  vi.spyOn(files, 'readText').mockImplementationOnce(async (...args) => {
    const result = await read(...args)
    entered.resolve()
    await resume.promise
    return result
  })
  const renewal = api.activate(first, agentId, revision, 'see')
  await entered.promise
  const withdraw = action === 'Widerruf'
  const result = withdraw ? api.revoke(second, agentId) : await api.activate(second, agentId, revision, 'view')
  resume.resolve()
  expect(result).toEqual({ ok: true })
  expect(await renewal).toEqual({ reason: 'not-saved' })
  expect(give).toHaveBeenCalledTimes(withdraw ? 1 : 2)
  const saved = await start().preview(first, agentId)
  expect(saved?.granted).toBe(withdraw ? undefined : 'view')
})

it('bindet Inbox-Starts an die aktuelle Aktivierung und genau das gelesene Profil', async () => {
  const { api, files } = setup()
  const queued = readProfileFile('helper.md', profile)
  if ('reason' in queued) throw new Error(queued.reason)
  const allowed = () => api.inboxActive(environment, queued)
  expect(await allowed()).toBe(false)
  const shown = await api.preview(owner, agentId)
  await api.activate(owner, agentId, shown!.revision, 'view')
  expect(await allowed()).toBe(true)
  expect(await api.inboxActive(environment, { ...queued, id: 'minimap' })).toBe(false)
  expect(await api.inboxActive(environment, { ...queued, body: 'Veraltete Rolle' })).toBe(false)
  expect(await allowed()).toBe(true)
  await files.writeText(environment, file, profile + 'neu', 'any')
  expect(await allowed()).toBe(false)
  await files.writeText(environment, file, profile, 'any')
  expect(await allowed()).toBe(false)
  await api.activate(owner, agentId, shown!.revision, 'view')
  expect(await allowed()).toBe(true)
  api.revoke(owner, agentId)
  expect(await allowed()).toBe(false)
})
