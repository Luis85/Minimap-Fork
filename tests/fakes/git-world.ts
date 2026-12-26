/**
 * Ein Repository als Antworten von `git` (git/08): dieselbe Datei nicht verfolgt oder geändert, vorgemerkt, in einem
 * Commit und in einem Stash, in den Formaten, die Minimap liest. So sieht jede Operation `git.*` sie, auch ohne ein `git`
 * der verlangten Fassung.
 */
import type { GitRun } from '../../src/main/ports/git-cli'
import type { Inspection } from '../../src/shared/git/explore'
import { fakeGitCli, gitOutput } from './git-cli'

export const HASH = 'a'.repeat(40)
export const PARENT = 'b'.repeat(40)
/** Der Stash und sein Commit der nicht verfolgten Dateien. */
export const STASH = { hash: 'c'.repeat(40), untracked: 'd'.repeat(40) }

export interface GitWorld {
  /** Wie Git die Datei nennt: relativ zum obersten Ordner. */
  path: string
  /** Ihr alter Name, wenn sie umbenannt ist. */
  from?: string
  /** Was in Branch, Betreff, Stash, Remote und Patch steht. */
  text: string
  /** Im Arbeitsordner neu statt geändert. */
  untracked?: boolean
  /** Der volle Pfad des Worktrees, in dem der Branch `neben` ausgecheckt ist; `git worktree list` nennt ihn auch. */
  worktree?: string
}

const lines = (...fields: string[]): GitRun => gitOutput(fields.map((field) => `${field}\0`).join(''))

/** `git diff -z --raw --numstat` für die eine Datei. */
export const changedFile = ({ path, from }: Pick<GitWorld, 'path' | 'from'>): GitRun =>
  from === undefined
    ? lines(':100644 100644 1111111 2222222 M', path, `1\t1\t${path}`)
    : lines(':100644 100644 1111111 1111111 R100', from, path, '0\t0\t', from, path)

function statusOf({ path, from, text, untracked }: GitWorld): GitRun {
  const head = [`# branch.oid ${HASH}`, `# branch.head ${text}`]
  const facts = `N... 100644 100644 100644 ${HASH} ${HASH}`
  if (untracked) return lines(...head, `? ${path}`)
  if (from === undefined) return lines(...head, `1 MM ${facts} ${path}`)
  return lines(...head, `2 R. ${facts} R100 ${path}`, from)
}

/** Was `git` auf eine Frage aus `git.inspect` ausgibt. */
function inspected({ path, from, text }: GitWorld, query: Inspection): GitRun {
  if (query.kind === 'tree') return lines(path)
  if (query.kind === 'blame')
    return gitOutput(`${HASH.slice(0, 8)} ${from === undefined ? '' : `${from} `}(Ada (x) 2026-12-26 1) ${text}\n`)
  if (query.kind === 'unmerged') return gitOutput(`100644 ${HASH} 1\t${path}\n`)
  if (query.kind === 'reflog')
    return gitOutput(`${HASH}\tHEAD@{0}\tpull https://ada:geheimes-token@example.com/x.git: ${text}\n`)
  return gitOutput(`${text}\n`)
}

/** `git`, das je Ordner sein Repository kennt; in jedem anderen Ordner scheitert es. */
export function gitOfWorlds(worldOf: (repo: string) => GitWorld | undefined) {
  const at =
    <Rest extends unknown[]>(answer: (world: GitWorld, ...rest: Rest) => GitRun) =>
    (repo: string, ...rest: Rest): GitRun => {
      const world = worldOf(repo)
      return world ? answer(world, ...rest) : gitOutput('', 128)
    }
  const patch = at(({ path, text }) => gitOutput(`diff --git a/${path} b/${path}\n@@ -1 +1 @@\n-alt\n+${text}\n`))
  /** Der Hauptordner und, wenn es einen gibt, der Worktree; `repo` ist beim Fragen immer der Hauptordner. */
  const listed = (repo: string): GitRun => {
    const world = worldOf(repo)
    if (!world) return gitOutput('', 128)
    const block = (path: string, branch: string) => `worktree ${path}\nHEAD ${HASH}\nbranch refs/heads/${branch}\n\n`
    return gitOutput(block(repo, world.text) + (world.worktree ? block(world.worktree, 'neben') : ''))
  }
  const commit = ({ text }: GitWorld) => [HASH, PARENT, 'Ada', '1700000000', text]
  return fakeGitCli({
    head: gitOutput(`${HASH}\n`),
    version: gitOutput('git version 2.48.1\n'),
    status: at(statusOf),
    listWorktrees: listed,
    commitLog: at(({ text }) => lines(HASH, 'Ada', '1700000000', text)),
    countCommits: at(() => gitOutput('1\n')),
    branchPatch: patch,
    openPatch: patch,
    headEntry: (repo, path) => {
      const world = worldOf(repo)
      return world ? lines(`100644 blob ${HASH} ${Buffer.byteLength(world.text)}\t${path}`) : gitOutput('', 128)
    },
    readBlob: at(({ text }) => gitOutput(text)),
    workingFiles: at(changedFile),
    commitFiles: at(changedFile),
    changedFiles: at(changedFile),
    stashFiles: at(changedFile),
    workingPatch: patch,
    commitPatch: patch,
    fileDiff: patch,
    history: at((world) => lines(...commit(world), '')),
    commitMessage: at((world) => lines(...commit(world))),
    inspectRepository: at(inspected),
    blameNames: at(({ path, from }) => gitOutput(`${HASH} 1 1 1\nauthor Ada (x)\nfilename ${from ?? path}\n\ttext\n`)),
    listIgnored: at(({ path }) => lines(path)),
    publishedRefs: at(({ text }) => gitOutput(`refs/remotes/origin/${text}\n`)),
    stashList: at(({ text }) =>
      lines('stash@{0}', STASH.hash, `${HASH} ${PARENT} ${STASH.untracked}`, '1700000000', `On main: ${text}`)
    ),
    localBranches: at(({ text, worktree = '' }) =>
      gitOutput(
        [
          ['*', `refs/heads/${text}`, '', '', '', '1700000000', ''],
          ['', 'refs/heads/neben', '', '', '', '1700000000', worktree]
        ]
          .map((fields) => `${fields.join('\0')}\n`)
          .join('')
      )
    ),
    remoteBranches: gitOutput(''),
    pushUrls: at(({ text }) => gitOutput(`https://example.com/${text}.git\n`))
  })
}
