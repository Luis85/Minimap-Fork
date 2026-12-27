/**
 * Der Handler von `git.show-worktree-file` (git/13): Er stellt die Vorschau eines Feldes auf eine Datei eines Worktrees,
 * den der Kern für die Umgebung kennt.
 *
 * Nur das Fenster selbst richtet ein Feld neu ein. Für jeden anderen muss es genau diese Datei schon zeigen: Was sonst dort
 * steht, etwa ein Editor, erführe vom Tausch nichts und folgte seiner Datei nicht mehr. Er liest sie nur neu und verdrängt
 * keine laufende Anfrage des Fensters.
 */
import { isOwner } from '../../../../shared/agent-api/caller'
import { gitFolder } from '../../../../shared/git/worktrees'
import type { gitShowOperations } from '../../../../shared/plugins/git/show-operations'
import type { WorktreeReadings } from '../../../git'
import type { PreviewFields } from '../../../ports/preview-fields'
import type { HandlersOf } from '../core-operations'

interface ShowHandlerParts {
  worktreeReading: WorktreeReadings
  previewFields: PreviewFields
}

export const showHandlers = ({
  worktreeReading,
  previewFields
}: ShowHandlerParts): HandlersOf<typeof gitShowOperations> => ({
  'git.show-worktree-file': {
    async scope({ caller: { environment }, input }) {
      const field = previewFields.field(environment, input.slot, input.window)
      return 'reason' in field ? field : { environment, pageIncluded: field.included }
    },
    async run({ caller, scope: { environment }, input: { path, file, slot, window } }) {
      const field = previewFields.field(environment, slot, window)
      if ('reason' in field) return field
      const shows = (): boolean => {
        const shown = field.shown()
        return shown?.root === path && shown.entry === file && !shown.ticketCopy
      }
      const own = isOwner(caller)
      const reachable = own || shows()
      // Vor jedem Warten: Was das Fenster danach meldet, überholt seine Anfrage.
      const current = own ? field.begin() : shows
      const found = await worktreeReading(environment, caller).fileToShow(path, file)
      // Zuerst, gleich was das Feld zeigt: Sonst verriete der Grund, ob der Nutzer eine gesperrte Datei ansieht.
      if ('reason' in found && found.reason === 'outside-scope') return found
      if (!reachable) return { reason: 'not-visible' }
      if (!current()) return { ok: true, value: { outcome: 'stale' } }
      if ('reason' in found) return found
      if (own) field.show({ root: gitFolder(path), entry: file, ticketCopy: false })
      else field.showAgain()
      return { ok: true, value: { outcome: 'shown' } }
    }
  }
})
