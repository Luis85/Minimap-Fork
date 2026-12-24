/**
 * Öffnet den Thread eines Agenten-Turns im App Server (agent-inbox/17), mit der Anmeldung und Konfiguration des Nutzers:
 * prüft das Konto, dass keine Schicht des Projekts gilt, und dass Codex Sandbox und Freigaben so meldet, wie Minimap
 * sie verlangt. Stimmt etwas nicht, beginnt kein Turn.
 */
import * as v from 'valibot'
import type { TurnFailureReason, TurnInput } from '../../../shared/agent-provider'
import { sessionIdSchema, type SessionId } from '../../../shared/brands'
import { codexThreadAnswer } from '../../../shared/cli-calls/codex'
import {
  CODEX_TURN_PROVIDER,
  codexInboxPolicy,
  codexTurnServers,
  type CodexInboxServer
} from '../../../shared/cli-calls/codex-turn'
import type { Refused } from '../../../shared/file-problem'
import type { NativeReason } from '../../../shared/sessions/native-values'
import { asObject } from '../../../shared/util/as-object'
import type { Rpc } from './rpc'

type Stop = Refused<TurnFailureReason>

const layers = v.object({
  config: v.unknown(),
  layers: v.array(v.object({ name: v.object({ type: v.string() }), disabledReason: v.nullish(v.string()) }))
})
const threadReply = v.object({
  model: v.string(),
  modelProvider: v.literal(CODEX_TURN_PROVIDER),
  approvalPolicy: v.string(),
  approvalsReviewer: v.literal('user'),
  sandbox: v.object({ type: v.string(), networkAccess: v.optional(v.boolean(), false) }),
  thread: v.object({ id: sessionIdSchema })
})
const modelList = v.object({
  data: v.array(
    v.object({ model: v.string(), supportedReasoningEfforts: v.array(v.object({ reasoningEffort: v.string() })) })
  )
})

const REASONS: Partial<Record<NativeReason, TurnFailureReason>> = {
  'rate-limited': 'rate-limited',
  expired: 'signed-out',
  missing: 'session-not-found',
  busy: 'session-busy'
}
/** Der Grund des App Servers als Grund des Turns. */
export const turnReason = (reason: NativeReason): TurnFailureReason => REASONS[reason] ?? 'failed'

const incompatible: Stop = { reason: 'program-incompatible' }

/** Nur die Anmeldung mit ChatGPT gilt; ein API-Schlüssel in der CLI zählt als abgemeldet (Q34). */
async function accountStop(rpc: Rpc): Promise<Stop | undefined> {
  const read = await rpc.call('account/read', { refreshToken: false })
  if ('reason' in read) return { reason: turnReason(read.reason) }
  return asObject(asObject(read.value)['account'])['type'] === 'chatgpt' ? undefined : { reason: 'signed-out' }
}

/** So nennt Codex 0.175.0 eine Schicht, die Minimap ausdrücklich nicht vertraut; eine bloß unentschiedene heißt anders. */
const UNTRUSTED = 'is marked as untrusted'

/**
 * Die MCP-Server des Nutzers; ein Grund, wenn eine Schicht des Projekts gilt oder nur mangels Entscheidung ausbleibt.
 * Ein neuer Wortlaut in Codex hält den Turn an, statt ein Projekt ungeprüft mitzunehmen.
 */
async function foreignServers(rpc: Rpc, cwd: string): Promise<{ names: string[] } | Stop> {
  const read = await rpc.call('config/read', { cwd, includeLayers: true })
  if ('reason' in read) return { reason: turnReason(read.reason) }
  const parsed = v.safeParse(layers, read.value)
  if (!parsed.success) return incompatible
  if (
    parsed.output.layers.some(
      ({ name, disabledReason }) => name.type === 'project' && !disabledReason?.includes(UNTRUSTED)
    )
  )
    return incompatible
  return { names: Object.keys(asObject(asObject(parsed.output.config)['mcp_servers'])) }
}

/** Ob das Modell den verlangten Aufwand kennt; ohne Eintrag in der Liste entscheidet Codex. */
async function effortStop(rpc: Rpc, model: string, effort: TurnInput['effort']): Promise<Stop | undefined> {
  if (!effort) return undefined
  const read = await rpc.call('model/list', { includeHidden: true })
  const parsed = v.safeParse(modelList, 'value' in read ? read.value : undefined)
  const known = parsed.success ? parsed.output.data.find((item) => item.model === model) : undefined
  if (!known || known.supportedReasoningEfforts.some(({ reasoningEffort }) => reasoningEffort === effort))
    return undefined
  return { reason: 'value-invalid' }
}

export async function openThread(
  rpc: Rpc,
  input: TurnInput,
  inbox: CodexInboxServer | undefined
): Promise<{ threadId: SessionId } | Stop> {
  const { cwd, session, model } = input
  const ready = await rpc.call('initialize', {
    clientInfo: { name: 'Minimap', title: 'Minimap', version: '1' },
    capabilities: { experimentalApi: false }
  })
  if ('reason' in ready) return { reason: turnReason(ready.reason) }
  rpc.send({ method: 'initialized' })
  const signedOut = await accountStop(rpc)
  if (signedOut) return signedOut
  const servers = await foreignServers(rpc, cwd)
  if ('reason' in servers) return servers
  const { thread: policy } = codexInboxPolicy(input.capabilityProfile, cwd)
  const params = {
    cwd,
    ...policy,
    approvalsReviewer: 'user',
    modelProvider: CODEX_TURN_PROVIDER,
    config: codexTurnServers(servers.names, inbox),
    ...(model && { model })
  }
  const opened = await (session.kind === 'new'
    ? rpc.call('thread/start', params)
    : rpc.call('thread/resume', { ...params, threadId: session.id, excludeTurns: true }))
  if ('reason' in opened) return { reason: turnReason(opened.reason) }
  const reply = v.safeParse(threadReply, opened.value)
  if (!reply.success) return incompatible
  const { thread, sandbox, approvalPolicy } = reply.output
  const expected = codexThreadAnswer(policy)
  if (
    approvalPolicy !== expected.approvalPolicy ||
    sandbox.type !== expected.sandbox.type ||
    sandbox.networkAccess ||
    (session.kind === 'resume' && thread.id !== session.id)
  )
    return incompatible
  // Das Öffnen des Threads darf am Vertrauen nichts geändert haben.
  const after = await foreignServers(rpc, cwd)
  if ('reason' in after) return after
  return (await effortStop(rpc, reply.output.model, input.effort)) ?? { threadId: thread.id }
}
