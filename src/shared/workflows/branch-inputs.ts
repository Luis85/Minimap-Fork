/**
 * Branchnamen aus einem Ereignis in einem Auftrag (workflows/74). Git erlaubt in Namen Zeichen, die eine Shell auswertet,
 * und den Namen wählt, wer den Branch anlegt: Ein Agent oder Skript, das ihn in einen Befehl setzt, führte ihn aus.
 */
import type { WorkflowRun } from './journal'
import { branchFields } from './trigger-events'
import { triggerOf } from './triggers'

/** Was Bash, PowerShell oder `cmd` auswerten; PowerShell nimmt auch typografische Anführungszeichen. */
const SHELL = new Set('$`;|&()<>{}[]"\'‘’‚‛“”„!%*?~^\\')

/** Ob der Name auch ohne Anführungszeichen ein einziges Wort bleibt; Umlaute, `/`, `-`, `_`, `.`, `#`, `+` und `@` gehen. */
export const plainBranch = (name: string): boolean => [...name].every((char) => !SHELL.has(char) && !/\s/.test(char))

/** Ob der Auslöser dem Lauf einen Branchnamen mitgab, der in keinen Auftrag darf. */
export function unsafeBranch({
  definition,
  occurrence,
  checkpoints
}: Pick<WorkflowRun, 'definition' | 'occurrence' | 'checkpoints'>): boolean {
  const trigger = triggerOf(definition)
  if (!occurrence || trigger?.kind !== 'event') return false
  const fields = branchFields(trigger.event)
  const values = checkpoints[0]?.state.initial ?? {}
  return Object.entries(trigger.inputs ?? {}).some(([name, source]) => {
    const value = values['start.' + name]
    return fields.includes(source) && typeof value === 'string' && !plainBranch(value)
  })
}
