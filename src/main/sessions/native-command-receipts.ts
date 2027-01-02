/** Ordnet die Bestätigung eines Starts der Eingabe vor dem Ergänzen von Quellen und Arbeitsstand zu. */
import { createHash } from 'node:crypto'
import type { NativeDraft } from '../../shared/contract/native'
import type { NativeEntry } from '../ports/native-history'

/** Nur intern. Der Anbieter erhält die aufbereiteten Anhänge, der Beleg gilt der ursprünglichen Wahl. */
export type SubmittedDraft = NativeDraft & { inputDigest?: string }

type Turn = NativeEntry['conversation']['history'][number]
type Input = Pick<NativeDraft, 'references' | 'attachments' | 'workContext' | 'prompt'>

/** Die Reihenfolge der Verweise und Dateien zählt, die Reihenfolge der Felder eines Verweises nicht. */
export function commandDigest({ references, attachments, workContext, prompt }: Input) {
  const keys = [...new Set(references.flatMap((ref) => Object.keys(ref)))].sort()
  const links = JSON.stringify(references, keys)
  const files = (attachments ?? []).map(({ name, text }) => [name, text])
  const base = workContext && [workContext.id, workContext.revision, workContext.digest]
  return createHash('sha256')
    .update(JSON.stringify([prompt, links, files, base]))
    .digest('hex')
}

function digestOf(draft: SubmittedDraft) {
  return draft.inputDigest ?? commandDigest(draft)
}

export function recordReceipt(entry: NativeEntry, draft: SubmittedDraft, submittedAt: number) {
  // Für einen reinen Text genügt der Verlauf. Auch nur intern ergänzte Quellen müssen
  // sich bei einer späteren Wiederholung von einer ausdrücklichen Wahl unterscheiden lassen.
  if (!draft.references.length && !draft.attachments?.length && !draft.workContext) return
  const receipts = (entry.commandReceipts ??= [])
  receipts.push({ commandId: draft.commandId, submittedAt, digest: digestOf(draft) })
}

export function withdrawReceipt(entry: NativeEntry, commandId: string) {
  const receipts = entry.commandReceipts
  if (!receipts) return
  const index = receipts.findLastIndex((row) => row.commandId === commandId)
  if (index >= 0) receipts.splice(index, 1)
}

/**
 * Alle Belege der Runde müssen die Eingabe bestätigen, auch beim Abgleich mit der Datei. `other`: nachweislich ein anderer
 * Auftrag. `unproven`: Der Text ist derselbe, aber der Beleg fehlt, gleich warum, und der Verlauf allein sagt es nicht.
 * Steht dort, dass nichts mitging, genügt er: Ein Textauftrag hat nie einen Beleg.
 */
export function matchCommand(entry: NativeEntry, turn: Turn, draft: SubmittedDraft): 'same' | 'other' | 'unproven' {
  if (turn.prompt !== draft.prompt) return 'other'
  if (turn.submittedAt !== undefined && entry.disputedReceipts?.get(turn.commandId) === turn.submittedAt) return 'other'
  const receipts = entry.commandReceipts?.filter(
    (row) => row.commandId === turn.commandId && row.submittedAt === turn.submittedAt
  )
  const digest = digestOf(draft)
  if (receipts?.length) return receipts.every((row) => row.digest === digest) ? 'same' : 'other'
  // Ältere Verläufe kennen nur Dateinamen. Welchen Inhalt ein Anhang hatte, ist damit nicht belegt.
  const references = turn.references ?? []
  const isProven =
    !references.some((ref) => ref.kind === 'attachment') &&
    commandDigest({ prompt: turn.prompt, references }) === digest
  if (isProven) return 'same'
  return turn.references?.length === 0 ? 'other' : 'unproven'
}
