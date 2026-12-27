import { createGit, createStartupChecks, SealedGit } from './git/service'
import type { GitAdapters } from '../../ports/git-adapters'

/** Beim App-Start gibt Git seine privaten Adapter verschlossen heraus. Nur sein eigener Haupt-Teil öffnet sie, wenn die
 * Liste ihn bindet; kein anderes Plugin und nicht der Zusammenbau kommt an dessen Eingaben. */
export function assembleGit(parts: Parameters<typeof createGit>[0]) {
  const { git, automation, internals, dispose } = createGit(parts)
  return { git, automation, dispose, main: new SealedGit(internals) }
}
export type GitAutomation = ReturnType<typeof assembleGit>['automation']

/** Vor der ersten Beobachtung braucht der Autopilot nur diese beiden Prüfungen. */
export function gitStartChecks(parts: Pick<GitAdapters, 'gitCli'>, root: string) {
  return createStartupChecks(parts, root)
}
