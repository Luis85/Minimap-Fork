/**
 * Branches und Worktrees als Ziele der Verknüpfungen eines Chats (remote-control/238), nur gelesen: Git hat keinen Platz
 * für eine Session, darum steht die Verknüpfung allein auf dem Rechner (`LinkMarks`).
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { GitAnswer } from '../../../shared/git/git-availability'
import { branchesOf } from '../../../shared/git/new-worktree'
import { parseWorktreeList } from '../../../shared/git/worktree-output'
import { gitFolder, linkedWorktrees, worktreeName } from '../../../shared/git/worktrees'
import { processLanguage } from '../../../shared/i18n/current'
import { remoteText } from '../../../shared/i18n/remote'
import { containsPath, sameFolder, type PathPlatform } from '../../../shared/path-containment'
import type { LinkKind, LinkRef } from '../../../shared/sessions/chat-links'
import type { LinkTarget } from '../../ports/chat-links'
import type { Git } from '../../ports/git'
import type { ExampleReads } from '../../ports/git-reads'

export interface GitPlaceParts {
  gitCli: Pick<ExampleReads, 'listBranches' | 'listWorktrees'>
  worktrees: Pick<Git['worktrees'], 'viewsOf'>
  git: { checkout: Pick<Git['checkout'], 'idOfWorktree'> }
}
/** Was ein Pull Request über seinen Branch sagt. */
export interface BranchPull {
  id: string
  number?: number | undefined
  title: string
  state: 'open' | 'merged' | 'closed'
  branch?: string | undefined
}
interface Tree {
  id: string
  branch: string | null
  merged: boolean
  /** Sein Name unter `.git/worktrees/`, wie ihn `git.*` und `worktrees.*` nennen. */
  checkout?: string | undefined
}

const answered = (run: GitAnswer): string | undefined =>
  'reason' in run || run.exitCode !== 0 ? undefined : run.stdout

/** Ein Worktree im Projekt heißt nach seinem Weg ab dem Projekt, einer daneben nach seinem ganzen. */
function treeId(root: AbsolutePath, path: string, platform: PathPlatform): string {
  if (!containsPath(root, path, platform)) return path
  return path.slice(root.replace(/[\\/]+$/, '').length + 1).replaceAll('\\', '/')
}

export function gitPlaces({ gitCli, worktrees, git }: GitPlaceParts, platform: PathPlatform) {
  async function linkedTo(root: AbsolutePath) {
    const listed = answered(await gitCli.listWorktrees(root))
    const entries = listed === undefined ? undefined : parseWorktreeList(listed)
    return entries && linkedWorktrees(entries, root, platform)?.filter(({ prunable }) => !prunable)
  }
  async function treesOf(root: AbsolutePath): Promise<Tree[] | undefined> {
    const there = await linkedTo(root)
    const views = worktrees.viewsOf(root)
    if (!there) return undefined
    return Promise.all(
      there.map(async ({ path, branch }) => {
        const checkout = await git.checkout.idOfWorktree(root, path)
        return {
          ...{ id: treeId(root, path, platform), branch },
          merged: views.some((view) => sameFolder(view.path, path, platform) && view.state?.kind === 'merged'),
          ...('value' in checkout && { checkout: checkout.value })
        }
      })
    )
  }
  const readBranches = async (root: AbsolutePath): Promise<string[] | undefined> => {
    const listed = answered(await gitCli.listBranches(root))
    return listed === undefined ? undefined : branchesOf(listed)
  }
  return {
    /** Die Ordner der übrigen Worktrees; leer, wenn Git nicht antwortet. */
    folders: async (root: AbsolutePath): Promise<AbsolutePath[]> =>
      ((await linkedTo(root)) ?? []).map(({ path }) => gitFolder(path)),
    /** `pulls`: Ist einer zu einem Branch gemergt, ist es auch der Branch; ein Squash hinterlässt in Git keine Spur. */
    async targets(
      root: AbsolutePath,
      pulls: readonly BranchPull[]
    ): Promise<{ targets: LinkTarget[]; unread: LinkKind[] }> {
      const [branches, trees] = await Promise.all([readBranches(root), treesOf(root)])
      const merged = (branch: string | null): boolean => {
        const own = pulls.filter((pull) => branch !== null && pull.branch === branch)
        return own.some(({ state }) => state === 'merged') && !own.some(({ state }) => state === 'open')
      }
      const target = (kind: 'branch' | 'worktree', id: string, done: boolean, at?: string): LinkTarget => ({
        ...{ kind, id, sessions: [] },
        ...(done && { state: 'merged' }),
        ...(at !== undefined && { at })
      })
      return {
        targets: [
          ...(branches ?? []).map((name) =>
            target('branch', name, merged(name) || !!trees?.some((tree) => tree.branch === name && tree.merged))
          ),
          ...(trees ?? []).map(({ id, branch, merged: done, checkout }) =>
            target('worktree', id, done || merged(branch), checkout)
          )
        ],
        unread: [...(branches ? [] : (['branch'] as const)), ...(trees ? [] : (['worktree'] as const))]
      }
    },
    /** Was zu einem Branch oder Worktree gehört, als kurze Liste zum Lesen. */
    async sourceOf(root: AbsolutePath, { kind, id }: LinkRef, pulls: readonly BranchPull[]) {
      const trees = (await treesOf(root)) ?? []
      const tree = trees.find((one) => (kind === 'worktree' ? one.id : one.branch) === id)
      if (kind === 'worktree' && !tree) return undefined
      const branch = kind === 'branch' ? id : tree?.branch
      const { kinds } = remoteText(processLanguage()).linked
      const facts = [
        branch && `${kinds.branch}: ${branch}`,
        tree && `${kinds.worktree}: ${tree.id}`,
        ...pulls
          .filter((pull) => branch && pull.branch === branch)
          .map((pull) => `${kinds['pull-request']}: ${pull.number ? `#${pull.number} ` : ''}${pull.title}`)
      ]
      return {
        title: kind === 'worktree' ? worktreeName(id) : id,
        text: facts.flatMap((fact) => (fact ? [`- ${fact}`] : [])).join('\n')
      }
    }
  }
}
