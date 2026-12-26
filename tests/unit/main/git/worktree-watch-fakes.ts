/** Gemeinsame Ersatzteile der Tests von `watchWorktrees` und `createWorktrees` (worktree-watch*.test.ts). */
import type { GitRun } from '@src/main/ports/git-cli'
import { fakeGitCli, gitOutput } from '../../../fakes/git-cli'
import { fakeWorktreeFiles } from '../../../fakes/worktree-files'
import type { Worktrees } from '@src/main/git/worktree-watch'
import type { ScopeOf } from '@src/main/page/connection-scope'
import type { WindowConnection } from '@src/main/ports/connection'
import type { Disposable } from '@src/main/ports/disposable'

export const VERSION = gitOutput('git version 2.48.1.windows.1\n')
export const HEAD = gitOutput('d7d5b1d2bdd3804e9bdae2c103695137a670671a\n')
export const MAIN_HEAD = 'd7d5b1d2bdd3804e9bdae2c103695137a670671a'
export const CLEAN = gitOutput('# branch.oid abc\0# branch.head x\0')

/** `git worktree list --porcelain` für den Hauptordner `/repo` und seine Worktrees. */
export function listing(
  worktrees: { path: string; branch?: string; head?: string; locked?: boolean }[],
  main = '/repo'
): GitRun {
  const block = (path: string, branch: string | undefined, head = MAIN_HEAD, locked = false) =>
    `worktree ${path}\nHEAD ${head}\n${branch ? `branch refs/heads/${branch}` : 'detached'}\n` +
    (locked ? 'locked\n' : '')
  return gitOutput(
    [block(main, 'main'), ...worktrees.map((wt) => block(wt.path, wt.branch, wt.head, wt.locked))].join('\n') + '\n'
  )
}

/** Die Ordner, die es gibt; `links` nennt echte Pfade hinter Verknüpfungen. */
export const folders = (...paths: string[]) => fakeWorktreeFiles(paths)

export const commands = (cli: ReturnType<typeof fakeGitCli>, command: string) =>
  cli.calls.filter((call) => call.command === command).length

export const settle = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms))

/** Was ein Fenster gerade zeigt; ein neuer Ordner löst den alten ab. */
const shown = new WeakMap<WindowConnection, Disposable>()

/** Zeigt die Worktrees in einem Fenster, bis es schließt, wie der Strom `git.watch-worktrees`; sie kommen auf `send` an. */
export function showIn(
  worktrees: Pick<Worktrees, 'follow'>,
  environment: string,
  page: WindowConnection,
  scopeOf: ScopeOf
): void {
  shown.get(page)?.dispose()
  const following = worktrees.follow(environment, {
    seen(listed, support) {
      page.send('worktree-support', support)
      page.send('worktrees', listed)
    }
  })
  shown.set(page, following)
  scopeOf(page).own(following)
}
