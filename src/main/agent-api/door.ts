/**
 * Die lokale Tür der Agenten-API (agenten-zugriff/16, ADR 0034, Nachtrag zu ADR 0024): was eine Zeile der CLI
 * bedeutet. Zuerst die Fassung (eine andere Hauptnummer ergibt `api-version-mismatch`), dann der Rahmen
 * (`invalid-input`), dann der Aufrufer aus den vorgelegten Tokens (Ticket 15, Weg `cli`) und zuletzt das Tor, das
 * Operation, Eingabe, Ziel und Zugriff prüft. Die Tür spricht nur den Katalog, nie den internen Vertrag.
 *
 * `folder` aus dem Rahmen ändert die Umgebung des Aufrufers nicht; die kommt aus dem Token. Das Tor vergleicht ihn
 * nur mit den Ordnern eines Tokens mit Lauf (agenten-zugriff/25). Nannte ihn der Mensch mit `--folder` (`folderNamed`) und
 * gehört das Token nicht dazu, antwortet die Tür `outside-scope`, bevor das Tor etwas prüft oder eine Anfrage anlegt.
 * Kein Token erscheint in einer Antwort. Die Tür wirft nie.
 *
 * Eigene Rahmen (ADR 0059) gehen nicht durch das Tor: `stop` (agenten-zugriff/33) und `token` (agenten-zugriff/35).
 *
 * Eine Anfrage nach einem Strom (agenten-zugriff/38) abonniert ihn am Tor und ergibt seine Zeilen. Sie braucht eine
 * `id` (`door-connection.ts`); ohne ist sie `invalid-input`, bevor das Tor etwas prüft.
 */
import { findOperation, isStream } from '../../shared/agent-api/define-operation'
import { hasCallId } from '../../shared/agent-api/door-connection'
import {
  doorForeignFolder,
  doorReplyOf,
  doorStopping,
  doorStopRefused,
  doorStreamReply,
  doorTokenReply,
  readDoorRequest,
  refusedReply,
  type DoorReply
} from '../../shared/agent-api/door-frames'
import { idsOf, LIST_WAIT_MS, sameList } from '../../shared/agent-api/door-list'
import type { NotCheckedCause, StopRefusal } from '../../shared/agent-api/own-commands'
import type { TokenCommand } from '../../shared/agent-api/client-token-frames'
import { heldBy } from '../../shared/util/async-iterable'
import type { PresentedTokens } from './callers'
import type { AgentApiGate, NoCaller, RecognizedCaller } from './gate'
import type { StreamElement } from './operation-stream'
import type { TokenDesk } from './token-desk'

/** Der Aufrufer zu den Tokens einer Anfrage, oder `no-caller` bzw. `access-revoked`. */
export type DoorCallerOf = (tokens: PresentedTokens) => RecognizedCaller | NoCaller

interface DoorParts {
  /** Ohne `operations` und `subscribe` kennt die Tür keine Ströme (`unknown-operation`). */
  gate: Pick<AgentApiGate, 'answer' | 'available' | 'onAvailableChange' | 'instructions'> &
    Partial<Pick<AgentApiGate, 'operations' | 'subscribe'>>
  callerOf: DoorCallerOf
  /** Gehört der Ordner aus `--folder` zur Umgebung des Aufrufers? Ohne lehnt die Tür jeden so genannten Ordner ab. */
  belongs?: ((folder: string, caller: RecognizedCaller) => Promise<boolean>) | undefined
  /**
   * Beendet den Kern auf `minimap stop` (ADR 0059): `ok`, oder was ihn hält. Nur im Kern aus `minimap serve`; ohne
   * antwortet die Tür `not-served`. `signal`: Der Fragende hat die Antwort oder ist fort.
   */
  stop?:
    | ((signal?: AbortSignal) => Promise<{ ok: true } | { reason: StopRefusal; cause?: NotCheckedCause }>)
    | undefined
  /** Verwaltet die Client-Tokens für `minimap token` (ADR 0059); ohne antwortet die Tür `not-loaded`. */
  tokens?: TokenDesk | undefined
}

async function* streamReplies(elements: AsyncIterable<StreamElement>): AsyncGenerator<DoorReply> {
  for await (const element of elements) yield doorStreamReply(element)
}

async function stopReply({ stop }: DoorParts, signal?: AbortSignal): Promise<DoorReply> {
  const answer = (await stop?.(signal)) ?? { reason: 'not-served' as const }
  return 'ok' in answer ? doorStopping() : doorStopRefused(answer)
}

/** Nennt die Anfrage ausdrücklich einen Ordner, zu dem das Token nicht gehört? */
const namesForeignFolder = async (
  { belongs }: DoorParts,
  { folder, folderNamed }: { folder?: string | undefined; folderNamed?: boolean | undefined },
  caller: RecognizedCaller | NoCaller
): Promise<boolean> =>
  folderNamed === true && !('reason' in caller) && !(folder !== undefined && (await belongs?.(folder, caller)))

async function tokenReply({ tokens }: DoorParts, command: TokenCommand, signal?: AbortSignal): Promise<DoorReply> {
  const answer = (await tokens?.(command, signal)) ?? { reason: 'not-loaded' }
  return 'ok' in answer ? doorTokenReply(answer.value) : refusedReply(answer.reason)
}

/** Was die Tür mit einer Zeile tut: eine Antwort, bei einem Strom seine Zeilen. */
type DoorAnswer = (frame: unknown, signal?: AbortSignal) => Promise<DoorReply | AsyncIterable<DoorReply>>

/** Die Antwort der Tür auf eine Zeile. */
export function createAgentDoor(parts: DoorParts): DoorAnswer {
  const { gate } = parts
  /** Die Operationen des Aufrufers; mit `known` erst, wenn sie davon abweichen, spätestens nach `LIST_WAIT_MS`. */
  async function offered(caller: RecognizedCaller | NoCaller, known?: readonly string[], signal?: AbortSignal) {
    const now = () => idsOf(gate.available(caller))
    if (known && sameList(now(), known) && !signal?.aborted) {
      await new Promise<void>((resolve) => {
        const timer = setTimeout(done, LIST_WAIT_MS)
        const watched = gate.onAvailableChange(() => {
          if (!sameList(now(), known)) done()
        })
        signal?.addEventListener('abort', done, { once: true })
        function done(): void {
          clearTimeout(timer)
          watched.dispose()
          signal?.removeEventListener('abort', done)
          resolve()
        }
      })
    }
    const instructions = gate.instructions(caller)
    return doorReplyOf({ ok: true, value: { operations: now(), ...(instructions && { instructions }) } })
  }
  return async (frame, signal) => {
    const request = readDoorRequest(frame)
    if ('reason' in request) return refusedReply(request.reason)
    try {
      // Vor dem Aufrufer und am Schalter `mcpServerMinimap` vorbei: Eigene Rahmen sind keine Operationen und brauchen kein Token.
      if ('stop' in request) return await stopReply(parts, signal)
      if ('token' in request) return await tokenReply(parts, request.token, signal)
      const caller = parts.callerOf({ agentToken: request.tokens.agent, clientToken: request.tokens.client })
      if ('list' in request) return await offered(caller, request.list.known, signal)
      if (await namesForeignFolder(parts, request, caller)) return doorForeignFolder()
      const { operation, input, folder } = request
      const call = { operation, caller, input, folder, signal }
      const named = findOperation(gate.operations ?? [], operation)
      if (!gate.subscribe || !named || !isStream(named)) return doorReplyOf(await gate.answer(call))
      if (!hasCallId(frame)) return refusedReply('invalid-input')
      const stream = await gate.subscribe(call)
      return 'reason' in stream ? refusedReply(stream.reason, stream.detail) : heldBy(streamReplies(stream), stream)
    } catch {
      return refusedReply('operation-failed')
    }
  }
}
