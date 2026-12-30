// Was der Dienst der Arbeitsstände meldet: gespeicherten Inhalt und Entzug, sonst nichts (remote-control/239).
import { expect, it } from 'vitest'
import { createWorkContexts } from '@src/main/work-contexts'
import type { ContextChange } from '@src/main/work-contexts/changes'
import type { AgentRecipient } from '@src/shared/work-contexts/access'
import { memoryWorkContextStore } from '@tests/fakes/work-context-store'

const env = '/projekt/a'
const session = '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93'
const codex: AgentRecipient = { kind: 'agent', session, instance: 'codex', agent: 'codex', account: 'konto-a' }
const operation = () => ({ operationId: crypto.randomUUID() })
const added = (section: string, base = 1) => ({
  ...operation(),
  base,
  changes: [{ kind: 'add' as const, entry: { id: crypto.randomUUID(), section, text: 'neu' } }]
})
const byUser = { provenance: { origin: 'user' as const } }

/** Ein Stand nach der Vorlage „feature“, in den Codex schreiben darf, und was seither gemeldet wurde. */
async function shared() {
  const contexts = createWorkContexts(memoryWorkContextStore(Date.now), {
    kind: async () => undefined,
    readText: async () => undefined,
    realPath: async (path) => path,
    directoryId: async (path) => 'id:' + path
  })
  const own = contexts.as({ kind: 'user' })
  const made = await own.create(env, { ...operation(), ...byUser, title: 'Stand', entries: [], template: 'feature' })
  if (!('value' in made)) throw new Error('nicht angelegt')
  const { id } = made.value
  const grant = await contexts.grant(env, id, { scope: 'session', use: 'target', recipient: codex })
  if (!('value' in grant)) throw new Error('nicht freigegeben')
  const told: ContextChange[] = []
  const listening = contexts.onChanged((change) => told.push(change))
  return { contexts, own, id, grant: grant.value.id, told, listening }
}

it('nennt eine Änderung des Nutzers ohne Session und die eines Agenten mit seiner', async () => {
  const { contexts, own, id, told } = await shared()
  await own.update(env, id, { ...added('notes'), ...byUser })
  await contexts.as(codex).contribute(env, id, added('done-tasks', 2))
  expect(told).toEqual([
    { kind: 'content', environment: env, id },
    { kind: 'content', environment: env, id, session }
  ])
})

it('meldet einen Vorschlag erst, wenn der Nutzer ihn annimmt', async () => {
  const { contexts, id, told } = await shared()
  const offered = await contexts.as(codex).contribute(env, id, added('decisions'))
  if (!('value' in offered)) throw new Error('kein Vorschlag')
  expect(told).toEqual([])
  await contexts.accept(env, id, offered.value.suggestions[0]!.id, operation())
  expect(told).toEqual([{ kind: 'content', environment: env, id }])
})

it('meldet nichts, was abgelehnt oder nur gelesen wurde, und nichts nach dem Abmelden', async () => {
  const { contexts, own, id, told, listening } = await shared()
  await own.read(env, id)
  await contexts.as(codex).update(env, id, { ...added('decisions'), ...byUser })
  await own.update(env, crypto.randomUUID(), { ...added('notes'), ...byUser })
  expect(told).toEqual([])
  listening.dispose()
  await own.update(env, id, { ...added('notes'), ...byUser })
  expect(told).toEqual([])
})

it('meldet den Entzug durch den Nutzer, nicht das Aufräumen und nicht das Freigeben', async () => {
  const { contexts, id, grant, told } = await shared()
  const right = { section: 'notes', confirm: false, export: false }
  await contexts.setSectionRight(env, id, { ...right, role: 'edit' })
  await contexts.revoke(env, id, grant, 'cleanup')
  expect(told).toEqual([])
  await contexts.setSectionRight(env, id, { ...right, role: 'private' })
  await contexts.revoke(env, id, grant)
  expect(told).toEqual([
    { kind: 'access-revoked', environment: env, id },
    { kind: 'access-revoked', environment: env, id }
  ])
})
