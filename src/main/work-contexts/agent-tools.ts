/**
 * Werkzeuge für Arbeitsstände im laufenden Auftrag (M15, Ticket 66; D18, D19, D28, D29, ADR 0029).
 * Anbieterneutral: Ein qualifizierter Adapter (später auch MCP, Ticket 69) meldet nur, wer aufruft,
 * und reicht die Eingabe des Agenten durch. Wer der Agent ist, bestimmt die Bindung der Session im
 * Hauptprozess (`recipientOf`), nie die Eingabe; Instanz und Konto des laufenden Auftrags meldet der
 * Adapter. Jede Operation geht über die vorhandenen Einstiege des Dienstes (`as(…)`, `loadSource`) und
 * damit durch die zentrale Prüfung; hier wird nichts ein zweites Mal geprüft.
 *
 * Nach einem Beitrag erfahren offene Fenster die neue Revision und neue Vorschläge, wie nach einer
 * Änderung im Editor. Ohne bestätigte Fähigkeit des Adapters gibt es keine Werkzeuge: Der Textweg bleibt.
 */
import { createHash } from 'node:crypto'
import * as v from 'valibot'
import { workContexts as entries } from '../../shared/contract/work-contexts'
import type { Recipient } from '../../shared/work-contexts/access'
import {
  agentCallSchema,
  inSections,
  progressChanges,
  toolOffer,
  type AgentCall,
  type ToolChannel,
  type ToolOffer,
  type ToolReply
} from '../../shared/work-contexts/agent-tools'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import type { ContributionResult } from '../../shared/work-contexts/suggestions'
import type { Broadcast } from '../page/publish'
import { recipientOf, type Identity } from './sessions'
import type { WorkContexts } from './work-contexts'

/**
 * Wer aufruft, wie der Adapter es aus seinem laufenden Auftrag kennt: Ordner und Session, wie Minimap
 * sie führt, Instanz und Konto der Verbindung und die Kennung des Werkzeugaufrufs beim Anbieter.
 */
export interface ToolCaller {
  environment: string
  sessionId: string
  providerId: string
  accountId: string
  call: string
}

interface AgentToolParts {
  contexts: Pick<WorkContexts, 'as' | 'loadSource'>
  /** Die bestätigte Bindung der Session in diesem Ordner (`sessionBinding`), sonst keine. */
  bindingOf(environment: string, sessionId: string): Identity | undefined
  /** Was der Adapter dieser Session technisch trägt (`toolChannel`). */
  channel(caller: ToolCaller): Promise<ToolChannel>
  /** Meldet offenen Fenstern Änderungen; fehlt er, meldet niemand etwas. */
  broadcast?: Broadcast | undefined
}

export interface AgentTools {
  /** Technische Fähigkeit und angebotene Operationen, getrennt von den Rechten. */
  offer(caller: ToolCaller): Promise<ToolOffer>
  /** Ein Aufruf des Agenten; die Eingabe ist fremd und wird hier gelesen. */
  call(caller: ToolCaller, input: unknown): Promise<ToolReply<unknown>>
}

/** Eine stabile UUID aus Text: Derselbe Aufruf ergibt denselben Vorgang und dieselben neuen Einträge. */
export function stableId(...parts: string[]): string {
  const hex = createHash('sha256').update(parts.join('\0')).digest('hex')
  const variant = ((parseInt(hex[16]!, 16) & 0x3) | 0x8).toString(16)
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

export function createAgentTools(parts: AgentToolParts): AgentTools {
  const { contexts } = parts
  /**
   * Der Empfänger: ohne Bindung eine ungeklärte Identität, die die Prüfung abweist. Weichen Instanz
   * oder Konto des laufenden Auftrags von der Freigabe ab, lehnt die Prüfung mit `identity-changed` ab.
   */
  function recipient(caller: ToolCaller): Recipient {
    const bound = parts.bindingOf(caller.environment, caller.sessionId)
    if (!bound) return { kind: 'unclear', cause: 'unknown-session' }
    return recipientOf({ sessionId: bound.sessionId, providerId: caller.providerId, accountId: caller.accountId })
  }
  /** Nach einem Beitrag: neue Revision und neue Vorschläge an alle offenen Fenster. */
  function announce(id: string, reply: WorkContextAccess<ContributionResult>) {
    if (!('value' in reply) || !parts.broadcast) return reply
    if (reply.value.applied) parts.broadcast(entries.changed, { id, revision: reply.value.revision })
    if (reply.value.suggestions.length) parts.broadcast(entries.suggestionsChanged, { id })
    return reply
  }
  async function load(caller: ToolCaller, who: Recipient, input: Extract<AgentCall, { op: 'load' }>) {
    const view = contexts.as(who)
    const own =
      input.revision === undefined
        ? await view.read(caller.environment, input.id)
        : await view.revision(caller.environment, input.id, input.revision)
    // Nicht im Projekt der Session: vielleicht eine ihrer Quellen, auch aus einem anderen Projekt.
    const found =
      'reason' in own && own.reason === 'not-found' && who.kind === 'agent'
        ? await contexts.loadSource(caller.environment, who, input.id, input.revision)
        : own
    if (!('value' in found)) return found
    const { id, revision } = found.value
    return { value: { id, revision, entries: inSections(found.value.entries, input.sections) } }
  }
  async function progress(caller: ToolCaller, who: Recipient, input: Extract<AgentCall, { op: 'progress' }>) {
    const view = contexts.as(who)
    const current = await view.read(caller.environment, input.id)
    if (!('value' in current)) return current
    const operationId = stableId(caller.sessionId, caller.call)
    const changes = progressChanges(input, current.value.entries, (index) => stableId(operationId, String(index)))
    if (!changes) return { reason: 'not-found' as const }
    const contribution = { operationId, base: input.base, changes, propose: false }
    return announce(input.id, await view.contribute(caller.environment, input.id, contribution))
  }
  async function run(caller: ToolCaller, input: AgentCall): Promise<ToolReply<unknown>> {
    const who = recipient(caller)
    const view = contexts.as(who)
    const { environment } = caller
    switch (input.op) {
      case 'list':
        return view.list(environment)
      case 'read': {
        const read = await view.read(environment, input.id)
        if (!('value' in read)) return read
        return { value: { ...read.value, entries: inSections(read.value.entries, input.sections) } }
      }
      case 'load':
        return load(caller, who, input)
      case 'history':
        return view.history(environment, input.id)
      case 'suggest': {
        const operationId = stableId(caller.sessionId, caller.call)
        const contribution = { operationId, base: input.base, changes: input.changes, propose: input.propose ?? false }
        return announce(input.id, await view.contribute(environment, input.id, contribution))
      }
      case 'progress':
        return progress(caller, who, input)
    }
  }
  return {
    offer: async (caller) => toolOffer(await parts.channel(caller)),
    async call(caller, input) {
      // Erst die Fähigkeit des Adapters: Ohne Nachweis gibt es keinen Werkzeugweg, nur den Textweg.
      if ((await parts.channel(caller)) !== 'confirmed') return { reason: 'unsupported' }
      const read = v.safeParse(agentCallSchema, input)
      return read.success ? run(caller, read.output) : { reason: 'invalid' }
    }
  }
}
