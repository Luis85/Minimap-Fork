/**
 * Welche Befehle der Vorbereitung der Nutzer je Ordner zugelassen hat (Spec
 * Q34): lokal in `userData/worktree-setup.json`, nie im Repo, ein Schlüssel je
 * Umgebung mit genau den zugelassenen Listen. Es können mehrere sein, denn
 * Branches nennen verschiedene Befehle (remote-control/156); jede hat der Nutzer
 * einzeln erlaubt, und eine geänderte gilt nicht mehr (`sameCommands`).
 * Ungültige Teile gelten als nicht zugelassen. „Workflow konfigurieren ›
 * Worktrees“ zeigt sie und entzieht alle zusammen (worktree-management/19).
 */
import { sameCommands } from '../../shared/git/worktree-setup'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { WorktreeProfile } from '../ports/worktree-profile'
import type { Logger } from '../ports/logger'

/** So viele Listen bleiben je Ordner; nach der ältesten fragt Minimap wieder. */
const MOST_LISTS = 10

/** Die Zustimmungen, einmal im Zusammenbau angelegt. Gelesen wird bei jeder Frage: Die Datei ist klein. */
export function createSetupApprovals(profile: WorktreeProfile, log: Pick<Logger, 'error'>, platform: PathPlatform) {
  function listsOf(environmentPath: string): string[][] {
    const stored = profile.approvals(folderKey(environmentPath, platform))
    if (stored !== 'unavailable') return stored
    log.error('worktree-setup.read', 'io')
    return []
  }

  function save(path: string, lists: readonly (readonly string[])[]): boolean {
    const ok = profile.saveApprovals(folderKey(path, platform), lists)
    if (!ok) log.error('worktree-setup.write', 'io')
    return ok
  }

  return {
    /** Hat der Nutzer genau diese Befehle für den Ordner zugelassen? */
    approved: (environmentPath: string, commands: readonly string[]): boolean =>
      listsOf(environmentPath).some((one) => sameCommands(one, commands)),
    /** Alle zugelassenen Befehle des Ordners, für „Workflow konfigurieren › Worktrees“; `undefined` ohne einen. */
    commandsOf(environmentPath: string): string[] | undefined {
      const lists = listsOf(environmentPath)
      return lists.length ? lists.flat() : undefined
    },
    /**
     * „Zustimmung entziehen“ (worktree-management/19): Der Eintrag des Ordners
     * geht mit allen Listen; danach fragt Minimap wieder. `false`, wenn das
     * Schreiben scheiterte.
     */
    revoke: (environmentPath: string): boolean => save(environmentPath, []),
    /** Merkt die Zustimmung neben den früheren; scheitert das Schreiben, fragt Minimap beim nächsten Mal wieder. */
    approve(environmentPath: string, commands: readonly string[]): void {
      const others = listsOf(environmentPath).filter((one) => !sameCommands(one, commands))
      save(environmentPath, [commands, ...others].slice(0, MOST_LISTS))
    }
  }
}

export type SetupApprovals = ReturnType<typeof createSetupApprovals>
