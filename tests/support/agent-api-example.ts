/**
 * Ein Beispielkatalog der Agenten-API für Tests (agenten-zugriff/14): Der echte Katalog hat noch keine Operationen
 * des Fachs. `demo.echo` liest (Ansicht) und wiederholt den Text `times` mal, `demo.peek` braucht „Sehen“ und kann `no-window` antworten.
 * `demo.follow` ist ein Strom (agenten-zugriff/38): Stand und Änderungen eines Zählers; er steht nicht im Beispielkatalog.
 */
import * as v from 'valibot'
import {
  agentIdSchema,
  clientIdSchema,
  type CallerInEnvironment,
  type HeldCaller,
  type Owner
} from '@src/shared/agent-api/caller'
import { defineOperation } from '@src/shared/agent-api/define-operation'
import { absolutePath } from '@src/shared/brands'

export const echo = defineOperation({
  id: 'demo.echo',
  useCase: 'test-the-gate',
  access: 'view',
  effect: 'read',
  needsApp: true,
  mcpTool: true,
  input: v.object({ text: v.string(), times: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))) }),
  output: v.object({ said: v.string() }),
  reasons: {},
  description: 'Echoes the text.'
})

export const peek = defineOperation({
  id: 'demo.peek',
  useCase: 'test-the-gate',
  access: 'see',
  effect: 'navigate',
  needsApp: false,
  mcpTool: true,
  input: v.object({ window: v.optional(v.string()) }),
  output: v.object({ width: v.number() }),
  reasons: { 'no-window': 'absent' },
  description: 'Looks at a window.'
})

export const follow = defineOperation({
  id: 'demo.follow',
  kind: 'stream',
  useCase: 'test-the-gate',
  access: 'see',
  effect: 'read',
  needsApp: true,
  input: v.object({ window: v.optional(v.string()) }),
  snapshot: v.object({ count: v.number() }),
  change: v.object({ added: v.number(), note: v.optional(v.string()) }),
  reasons: { 'no-window': 'absent' },
  description: 'Follows a counter.'
})

export const EXAMPLE_OPERATIONS = [echo, peek] as const

/** Die zwei festen Werkzeuge, die `tools/list` immer zuletzt nennt (agenten-zugriff/41). */
export const FIXED_TOOLS = ['search-catalog', 'call-operation']

export const U = absolutePath('/u')
export const agentId = v.parse(agentIdSchema, 'minimap')
export const clientId = v.parse(clientIdSchema, 'codex-1')
export const ownAgent: HeldCaller = { kind: 'minimap-agent', agentId, environment: U }
export const codex: HeldCaller = { kind: 'external', client: clientId, connection: 'mcp', environment: U }
/** Der Nutzer an einem Fenster der Umgebung (agenten-zugriff/43). */
export const owner: Owner & CallerInEnvironment = { kind: 'owner', environment: U }
