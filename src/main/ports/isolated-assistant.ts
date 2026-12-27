/** Schmaler Zugang zu isolierten Vorschlägen des Studio-Assistenten über den Harness. */
import type { HarnessRefusal } from '../../shared/harness/refusals'
import type { AbsolutePath, SessionId } from '../../shared/brands'

/** Die Kennung stammt aus der Belegung. Das Modell erhält nur den freigegebenen Prompt, keinen Ordner. */
interface IsolatedInput {
  sessionId: SessionId
  model: string
  prompt: string
  allowed: () => boolean
  signal: AbortSignal
}

export type IsolatedAssistants = (account: string) =>
  | {
      current(): boolean
      run<T extends { body: string } | { reason: string }>(
        root: AbsolutePath,
        input: IsolatedInput,
        check: (text: string) => T
      ): Promise<T | { reason: HarnessRefusal } | undefined>
    }
  | undefined
