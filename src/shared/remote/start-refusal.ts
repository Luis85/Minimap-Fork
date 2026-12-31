/** Warum der Rechner auf Wunsch des Handys keine Session begann. */
import * as v from 'valibot'
import { excessReferenceCount } from '../sessions/native-context'
import { missingRef } from './mentions'
import { startStep } from './start-steps'

/**
 * Warum keine Session begann. `changed`: Anbieter, Modell, Aufwand oder Berechtigung stehen nicht mehr zur Wahl.
 * `busy`: Im Ordner schreibt schon jemand. `setup`: Die Befehle des neuen Worktrees brauchen eine Zustimmung am Rechner.
 * `no-pull`: Den Pull Request gibt es nicht mehr. `no-worktree`: Sein Branch liegt hier in keinem
 * Worktree und kommt aus einem Fork. `handed`: Der Pull Request ist beim Autopiloten, oder der fragt nicht mehr dasselbe.
 * `diverged`: Der Worktree lässt sich nicht auf den Stand von GitHub bringen.
 * `begun`: Unter dieser Kennung begann schon ein anderer Auftrag; `chat` nennt seine Session (remote-control/449).
 * `slow`: Ein Schritt antwortete nicht in der Zeit, die er höchstens hat. `cancelled`: Das Handy brach ihn ab.
 * `empty`, `too-large`, `no-history`: Aus der Session, die der neue Chat fortsetzt, entsteht keine erste Nachricht.
 */
export const startRefusal = v.pipe(
  v.object({
    reason: v.picklist([
      'right',
      'closed',
      'changed',
      'signed-out',
      'unavailable',
      'busy',
      'setup',
      'worktree',
      'failed',
      'empty',
      'too-large',
      'no-history',
      'no-pull',
      'no-worktree',
      'handed',
      'diverged',
      'github',
      'no-item',
      'begun',
      'slow',
      'cancelled'
    ]),
    /** Die Einträge, die mitgehen sollten und nicht mehr da sind. */
    missing: v.optional(v.array(missingRef)),
    /** Der Branch eines Worktrees, der dabei entstand und bleibt. */
    worktree: v.optional(v.string()),
    /** Die Session, die unter dieser Kennung schon begann. */
    chat: v.optional(v.string()),
    /** Bei welchem Schritt es endete. */
    step: v.optional(startStep),
    referenceCount: v.optional(excessReferenceCount)
  }),
  v.check(
    ({ reason, referenceCount, missing, chat }) =>
      referenceCount === undefined || (reason === 'failed' && !missing && chat === undefined)
  )
)
export type RemoteStartRefusal = v.InferOutput<typeof startRefusal>
