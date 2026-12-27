/**
 * Einträge des Fensters, die ihre Operation am Tor fragen, ihre eigene Antwortform aber behalten (workflow-board/71):
 * So bleibt die Oberfläche, wie sie ist, und Fenster, CLI und Agenten rufen denselben Handler. Heraus kommt der Wert
 * oder ein eigener Grund der Operation. Alles andere (`operation-failed`, keine Umgebung) lehnt die Anfrage ab, so wie
 * vorher ein Wurf der Route (`unknownReasonFor`).
 */
import * as v from 'valibot'
import type { AgentCall, AgentStream } from '../../../shared/agent-api/define-operation'
import type { RefusalDetail } from '../../../shared/agent-api/refusal-detail'
import { operationRequest } from '../../../shared/contract/operation-request'
import type { WindowConnection } from '../../ports/connection'
import { askAsWindow, askGate, snapshotAsWindow, unknownReasonFor, type AgentOperationParts } from './agent-operations'

/** Ein eigener Grund; hat die Operation keinen, bleibt nur der Wert. */
type OwnReason<Op extends AgentCall> = [keyof Op['reasons'] & string] extends [never]
  ? never
  : { reason: keyof Op['reasons'] & string }

/** `until` bricht den einen Aufruf ab, solange das Fenster offen bleibt. */
export function askOperation<Op extends AgentCall>(parts: AgentOperationParts, operation: Op) {
  const ask = askGate(parts, operationRequest(operation))
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection,
    until?: AbortSignal
  ): Promise<v.InferOutput<Op['output']> | OwnReason<Op>> => {
    const unknown = unknownReasonFor(parts, sender)
    const answer = await ask(input, sender, until)
    if (!('reason' in answer)) return answer.value
    if (Object.hasOwn(operation.reasons, answer.reason)) return { reason: answer.reason } as OwnReason<Op>
    throw unknown(answer.reason)
  }
}

/** Die eigenen Gründe einer Operation in den Worten eines Eintrags: Wort des Fensters → Grund im Katalog. */
type WindowWords<Word extends string> = Readonly<Record<Word, string>>

/**
 * Fragt eine Operation für einen Eintrag mit `ok` und eigenen Worten für die Gründe (git/08, git/12): heraus kommt ihr
 * Wert mit `ok` oder das Wort zu ihrem Grund. Auf der Startseite, ohne Umgebung, ist es `nowhere`.
 */
export function askInWords<Op extends AgentCall, Word extends string>(
  parts: AgentOperationParts,
  operation: Op,
  words: WindowWords<Word>,
  nowhere: NoInfer<Word>
) {
  const ask = askGate<Op>(parts, operationRequest(operation))
  const known = Object.keys(words) as Word[]
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<({ ok: true } & v.InferOutput<Op['output']>) | { ok: false; reason: Word }> => {
    const unknown = unknownReasonFor(parts, sender)
    const answer = await ask(input, sender)
    if (!('reason' in answer)) return { ok: true, ...(answer.value as v.InferOutput<Op['output']> & object) }
    if (answer.reason === 'no-environment') return { ok: false, reason: nowhere }
    const word = known.find((one) => words[one] === answer.reason)
    if (word === undefined) throw unknown(answer.reason)
    return { ok: false, reason: word }
  }
}

/** Ein eigener Grund oder der eine allgemeine, den ein Handler für einen Pfad nach draußen gibt. */
type PathReason<Op extends AgentCall> = (keyof Op['reasons'] & string) | 'outside-scope'

/**
 * Wie `askOperation`, dazu mit der ganzen Einzelheit eines Grundes, etwa der Datei, an der ein Schreiben scheiterte
 * (workflow-board/72). `outside-scope` kommt hier ebenfalls als Grund heraus.
 */
export function askExplained<Op extends AgentCall>(parts: AgentOperationParts, operation: Op) {
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<
    { value: v.InferOutput<Op['output']> } | { reason: PathReason<Op>; detail: RefusalDetail | undefined }
  > => {
    const unknown = unknownReasonFor(parts, sender)
    const answer = await askAsWindow(parts, operation.id, input, sender)
    if ('reason' in answer) {
      const own = answer.reason === 'outside-scope' || Object.hasOwn(operation.reasons, answer.reason)
      if (own) return { reason: answer.reason as PathReason<Op>, detail: answer.detail }
      throw unknown(answer.reason)
    }
    const read = v.safeParse(operation.output, answer.value)
    if (read.success) return { value: read.output }
    throw unknown('operation-failed')
  }
}

/**
 * Wie `askExplained`, von der Einzelheit aber nur das Feld: `field` ist der JSON-Pointer auf das Feld der Eingabe, das er
 * meint (workflow-board/73).
 */
export function askWithField<Op extends AgentCall>(parts: AgentOperationParts, operation: Op) {
  const ask = askExplained(parts, operation)
  return async (
    input: v.InferOutput<Op['input']>,
    sender: WindowConnection
  ): Promise<v.InferOutput<Op['output']> | { reason: PathReason<Op>; field: string | undefined }> => {
    const answer = await ask(input, sender)
    return 'reason' in answer ? { reason: answer.reason, field: answer.detail?.path } : answer.value
  }
}

/**
 * Der Stand eines Stroms für einen Eintrag, der ihn mit einer Anfrage liest (workflow-board/88): das erste Element, danach
 * ist er abbestellt. Ein Grund lehnt die Anfrage ab.
 */
export function askSnapshot<Op extends AgentStream>(parts: AgentOperationParts, operation: Op) {
  return async (input: v.InferInput<Op['input']>, sender: WindowConnection): Promise<v.InferOutput<Op['snapshot']>> => {
    const unknown = unknownReasonFor(parts, sender)
    const answer = await snapshotAsWindow(parts, operation.id, input, sender)
    if ('reason' in answer) throw unknown(answer.reason)
    return answer.snapshot as v.InferOutput<Op['snapshot']>
  }
}
