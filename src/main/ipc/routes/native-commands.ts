/** Fenster und externe Clients beantworten dieselbe gespeicherte Anfrage am Tor. */
import { native, type NativeDraft } from '../../../shared/contract/native'
import { pauseSavedRow, type QueuePause } from '../../../shared/sessions/native-queue-pause'
import type { NativeSessions } from '../../sessions'
import { sessionsAnswer, sessionsInterrupt, sessionsSteer } from '../../../shared/agent-api/operations/native-turns'
import { operationRequest } from '../../../shared/contract/operation-request'
import type { NativeAnswer, NativeInterrupt, NativeSteer } from '../../../shared/sessions/native-provider'
import type { WindowConnection } from '../../ports/connection'
import type { NativeReply } from '../../ports/native-agent-provider'
import { visibleConversation } from '../../../shared/sessions/native-visible-history'
import type { NativeStartReply } from '../../ports/session-turns'
import type { NativeEntry } from '../../ports/native-history'
import { askGate, type AgentOperationParts } from './agent-operations'

/** Die Pause gehört zur Ablehnung. Das sendende Fenster kann inzwischen geschlossen sein.
 * Eine konkurrierende Sicherung oder ein Schreibfehler liefert keine Bestätigung. */
export function pauseWindowRow(sessions: NativeSessions, entry: NativeEntry, input: NativeDraft) {
  if (entry.conversation.history.some((turn) => turn.commandId === input.commandId)) return
  const change = pauseSavedRow(entry.draft, input)
  if (!change) return
  const { draft, pause } = change
  const result = sessions.saveDraft(entry.environment, { sessionId: input.sessionId, previous: pause.previous, draft })
  if ('value' in result) return pause
}

/** Nur eine protokollierte Ablehnung hebt den vorläufigen Eintrag im Verlauf auf.
 * Insbesondere kann ein Fehler beim Speichern auch nach dem Start auftreten. */
export function windowStartReply(
  reply: NativeStartReply,
  commandId: string,
  entry: Pick<NativeEntry, 'refusals' | 'conversation'>,
  pause?: QueuePause
) {
  if ('value' in reply) return { value: visibleConversation(reply.value) }
  // Die Zahl wurde vor dem Start ermittelt und hat keinen eigenen Ablehnungsbeleg.
  if ('referenceCount' in reply) return pause ? { ...reply, pause } : reply
  if (['unclear', 'timeout', 'connection-lost', 'invalid-result'].includes(reply.reason)) return reply
  const rows = entry.refusals?.filter((row) => row.commandId === commandId)
  if (rows?.length !== 1 || rows[0]?.reason !== reply.reason) return reply
  if (entry.conversation.history.some((turn) => turn.commandId === commandId)) return reply
  return { reason: reply.reason, refusedCommandId: commandId }
}

function accepted(reply: { ok: true } | { reason: string }): NativeReply<true> {
  if ('ok' in reply) return { value: true }
  switch (reply.reason) {
    case 'session-busy':
      return { reason: 'busy' }
    case 'not-found':
      return { reason: 'missing' }
    case 'folder-busy':
    case 'missing-folder':
    case 'wrong-run':
    case 'wrong-request':
    case 'expired':
    case 'permission-required':
    case 'unsupported':
      return { reason: reply.reason }
    default:
      return { reason: 'unavailable' }
  }
}

export function nativeCommands(parts: AgentOperationParts) {
  const answer = askGate(parts, operationRequest(sessionsAnswer))
  const interrupt = askGate(parts, operationRequest(sessionsInterrupt))
  const steer = askGate(parts, operationRequest(sessionsSteer))
  return {
    activity: askGate(parts, native.deviceActivity),
    async answer({ sessionId, ...input }: NativeAnswer, page: WindowConnection) {
      return accepted(await answer({ session: sessionId, ...input }, page))
    },
    async interrupt({ sessionId, runId }: NativeInterrupt, page: WindowConnection) {
      return accepted(await interrupt({ session: sessionId, runId }, page))
    },
    async steer({ sessionId, runId, text }: NativeSteer, page: WindowConnection) {
      return accepted(await steer({ session: sessionId, runId, prompt: text, references: [] }, page))
    }
  }
}
