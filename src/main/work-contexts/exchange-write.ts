/**
 * Das Schreiben einer bestätigten Austauschfassung (Ticket 67; ADR 0030, Forschung 48). Dateisystem und
 * Bestand teilen keine Transaktion: Ein offener Versuch aus einem früheren Lauf wird zuerst abgeglichen,
 * dann steht der neue Versuch im Bestand, bevor die Datei sich ändert. Erst wenn die Datei danach genau den
 * Text enthält, wird er zur gemeinsamen Basis. Jeder ungewisse Ausgang bleibt als Versuch stehen; die
 * nächste Vorschau gleicht ihn ab, bevor wiederholt wird.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { FileReason } from '../../shared/file-problem'
import { textDigest } from '../../shared/work-contexts/base-context'
import type { BaseState, ExchangeExpect, ExchangeOutcome, ExchangeStop } from '../../shared/work-contexts/exchange'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import type { EnvironmentFiles, Resolved, TextVersion } from '../ports/environment-files'
import type { WorkContextStore } from '../ports/work-context-store'

type Files = Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder' | 'resolve'>

export interface ConfirmedExchange {
  root: AbsolutePath
  entry: EntryPath
  folder: EntryPath
  /** Fehlt der Ordner, legt der Dienst ihn erst jetzt an; die Vorschau legte nichts an. */
  folderMissing: boolean
  text: string
  file: TextVersion | undefined
  base: BaseState
  included: { sections: string[]; derivations: string[] }
  expect: ExchangeExpect
  /** Ob das Ziel unmittelbar vor dem Ersetzen noch dasselbe ist. */
  sameTarget(now: Resolved): boolean
  /** Ob Inhalt und Rechte unmittelbar vor dem Ersetzen noch denselben Text ergeben. */
  sameContent(): Promise<boolean>
}

interface Where {
  projectId: string
  id: string
  checkoutId: string
}

/** Gründe, bei denen sicher nichts geschrieben wurde; `failed` lässt den Ausgang offen. */
const CERTAIN: ReadonlySet<FileReason> = new Set([
  'missing',
  'not-a-file',
  'outside',
  'locked',
  'denied',
  'no-space',
  'read-only',
  'too-large',
  'not-text'
])

export async function writeConfirmed(
  store: WorkContextStore,
  files: Files,
  { projectId, id, checkoutId }: Where,
  confirmed: ConfirmedExchange
): Promise<WorkContextAccess<ExchangeOutcome>> {
  const settle = (written?: string) =>
    store.settleExchange(
      projectId,
      id,
      checkoutId,
      written ? { kind: 'written', version: written } : { kind: 'dropped' }
    )
  const outcome = (value: ExchangeOutcome) => ({ value })
  const { base, file, text } = confirmed
  // Zuerst den Versuch eines früheren Laufs abgleichen: geschrieben wird er Basis, sonst entfällt er.
  if (base.kind === 'ready' && base.settle) {
    const settled = await settle(base.settle === 'promote' ? file?.version : undefined)
    if (!('value' in settled)) return settled
  }
  const attempt = { ...confirmed.included, revision: confirmed.expect.revision, digest: textDigest(text) }
  const begun = await store.beginExchange(projectId, id, checkoutId, {
    ...attempt,
    previous: file?.version ?? 'absent'
  })
  if (!('value' in begun)) return begun
  const dropped = async (value: ExchangeOutcome) => {
    await settle()
    return outcome(value)
  }
  if (confirmed.folderMissing) {
    const made = await files.makeFolder(confirmed.root, confirmed.folder, { parents: true })
    if (typeof made !== 'string') return dropped({ kind: 'failed', reason: made.reason })
  }
  let aborted: ExchangeStop | undefined
  const result = await files.update(
    confirmed.root,
    confirmed.entry,
    async () => {
      if (!confirmed.sameTarget(await files.resolve(confirmed.root, confirmed.entry))) aborted = 'target'
      else if (!(await confirmed.sameContent())) aborted = 'content'
      return aborted ? undefined : text
    },
    { expect: file ? { version: file.version } : 'absent', create: true }
  )
  if (aborted) return dropped({ kind: 'stopped', cause: aborted })
  if ('reason' in result) {
    if (result.reason === 'changed' || result.reason === 'exists') return dropped({ kind: 'stopped', cause: 'file' })
    return CERTAIN.has(result.reason)
      ? dropped({ kind: 'failed', reason: result.reason })
      : outcome({ kind: 'uncertain' })
  }
  // Erst die Datei selbst sagt, ob der Text angekommen ist; sonst bleibt der Versuch zum Abgleich stehen.
  const after = await files.readText(confirmed.root, confirmed.entry)
  if (!('text' in after) || after.text !== text) return outcome({ kind: 'uncertain' })
  const settled = await settle(after.version)
  if (!('value' in settled)) return outcome({ kind: 'uncertain' })
  return outcome({ kind: 'written', revision: confirmed.expect.revision, path: confirmed.entry })
}
