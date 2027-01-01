/**
 * Was `search-catalog` ohne Stufe sagt (agenten-zugriff/41): Anders als `catalog.list` antwortet es auch einem Aufrufer
 * ohne Erteilung oder mit widerrufenem Token. Tragbar ist das nur, solange er allein feste Texte der App sieht und beim
 * Nutzer nichts ankommt; das hält dieser Test am ausgelieferten Katalog fest.
 */
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import {
  callerScope,
  createAccessRegister,
  createAgentApiGate,
  createContributedOperations,
  minimapMcpServer,
  type CallerOf
} from '@src/main/agent-api'
import { AGENT_OPERATIONS } from '@src/shared/agent-api/catalog'
import { firstSentence, searchResult } from '@src/shared/agent-api/catalog-search'
import { catalogDescriptionOf } from '@src/shared/agent-api/mcp-face'
import { absolutePath } from '@src/shared/brands'
import { asObject } from '@src/shared/util/as-object'
import { recordingEvents } from '@tests/fakes/event-sink'
import { clientId, codex } from '@tests/support/agent-api-example'

const SECRET = absolutePath('/geheim/kundenprojekt')

/** Der ganze Katalog, alles an; ein Client hat Zugriff in einem anderen Ordner. */
function setup() {
  const events = recordingEvents()
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events,
    platform: 'posix',
    preGranted: () => ({})
  })
  access.grant({ kind: 'client', clientId }, SECRET, 'control')
  const handler = { scope: callerScope, run: async () => ({ reason: 'operation-failed' as const }) }
  const contributed = createContributedOperations(AGENT_OPERATIONS)
  contributed.add({ handlers: Object.fromEntries(AGENT_OPERATIONS.map(({ id }) => [id, handler])) })
  const gate = createAgentApiGate({ operations: [], handlers: {}, access, contributed })
  const search = async (callerOf: CallerOf, query: string) => {
    const client = { session: 's1', server: 'minimap' as const, name: undefined, version: undefined }
    const { signal } = new AbortController()
    const call = { client, folder: SECRET, tool: 'search-catalog', arguments: { query }, signal }
    return (await minimapMcpServer({ gate, callerOf }).call(call)).structured
  }
  return { access, events, search }
}

describe('search-catalog ohne Stufe', () => {
  it.each<[string, CallerOf]>([
    ['ohne Erteilung', () => codex],
    ['ohne Token', () => ({ reason: 'no-caller' })],
    ['mit widerrufenem Token', () => ({ reason: 'access-revoked' })]
  ])('%s: nur feste Texte des Katalogs, keine Anfrage und kein Ereignis', async (_who, callerOf) => {
    const { access, events, search } = setup()
    const [before, names] = [access.current(), events.names()]
    // „a“ trifft fast jede Operation, `ecs` eine kleine Gruppe.
    for (const query of ['a', 'ecs', 'window ticket']) {
      const reply = asObject(await search(callerOf, query))
      expect(reply['ok']).toBe(true)
      const { operations, near } = v.parse(searchResult, reply['result'])
      expect(operations.length).toBeGreaterThan(0)
      expect(near).toBeUndefined()
      for (const { id, description, access } of operations) {
        const operation = AGENT_OPERATIONS.find((one) => one.id === id)!
        expect(access).toBe(operation.access)
        expect(description).toBe(firstSentence(catalogDescriptionOf(AGENT_OPERATIONS, operation)))
      }
      expect(JSON.stringify(reply)).not.toContain(SECRET)
    }
    expect(access.current()).toEqual(before)
    expect(events.names()).toEqual(names)
  })
})
