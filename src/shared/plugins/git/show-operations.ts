/**
 * Anwendungsfall „Die Datei eines Worktrees zeigen“ (git/13): eine Datei aus einem Worktree der Umgebung in einem Feld
 * eines Fensters, nur zum Lesen. Sie tauscht den Inhalt eines Feldes, das es schon gibt, und öffnet keins; darum genügt
 * die Stufe Ansicht (E121). Ihr Inhalt geht nur an das Fenster (`preview.update`), nie an den Aufrufer. Rein.
 */
import * as v from 'valibot'
import { COMMON_REASONS, defineOperation } from '../../agent-api/define-operation'
import { windowReferenceSchema } from '../../agent-api/view'
import { filledEntry, paneId } from '../../contract/values'
import { worktreePath } from '../../contract/git'
import { EXAMPLE_PATH, FROM_LIST, PATHS, SHUT, UNKNOWN } from '../../contract/worktree-operations'

export const gitShowWorktreeFile = defineOperation({
  id: 'git.show-worktree-file',
  useCase: 'show-a-file-of-a-worktree',
  access: 'view',
  effect: 'navigate',
  needsApp: true,
  input: v.strictObject({
    path: worktreePath.entries.path,
    file: filledEntry,
    /** Das Feld des Hauptbereichs, etwa `p1`. */
    slot: paneId,
    window: v.optional(windowReferenceSchema.entries.windowId)
  }),
  output: v.strictObject({ outcome: v.picklist(['shown', 'stale']) }),
  reasons: {
    'no-window': 'absent',
    'not-visible': 'absent',
    'unknown-worktree': 'absent',
    'not-found': COMMON_REASONS['not-found']
  },
  description:
    'Shows a file of a worktree, source code too, read-only in a pane of a Minimap window, and follows it from there. ' +
    '"path" is the folder of the worktree, "slot" the id of the pane, such as p1. The answer never has the content; read ' +
    'it with git.worktree-text. It opens no pane: except for the window itself, the pane must show this file already, ' +
    `and it is read again. ${FROM_LIST}${PATHS}Outcome stale: the pane turned to something else meanwhile. Without a ` +
    'window id, the most recently focused window of your environment. no-window: there is none. not-visible: this pane ' +
    `does not show this file. not-found: the worktree has no such file, or a link leads out of it. ${UNKNOWN}${SHUT}`,
  example: { path: EXAMPLE_PATH, file: 'src/main.ts', slot: 'p1' }
})

export const gitShowOperations = [gitShowWorktreeFile] as const
