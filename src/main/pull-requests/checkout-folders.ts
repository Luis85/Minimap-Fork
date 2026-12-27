import type { AbsolutePath } from '../../shared/brands'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import type { Git } from '../ports/git'

interface BranchFolders {
  /** Git nennt auch Ordner, deren Anwesenheit nicht bestätigt ist. */
  listed: Set<string>
  /** Nur die von Git und der nativen Ordnerwahl bestätigten Arbeitskopien. */
  present: Set<AbsolutePath>
}

// In vollen POSIX-Pfaden gehört ein Backslash zum Namen. Windows-Git und der Dateiadapter nutzen verschiedene Trenner.
const comparable = (path: string) => (path.startsWith('/') ? path : path.replaceAll('\\', '/'))

/** Bestätigte Leseorte getrennt von eindeutigen Schreibzielen (M2-90, M2-91). */
export async function worktreesOf(root: AbsolutePath, git: Git) {
  const absent = new Set<string>()
  const [raw, known] = await Promise.all([
    git.workflow.listWorktrees(root),
    git.nativeFolders.list(root, { onAbsentLinked: (path) => absent.add(path) })
  ])
  const available = 'value' in known ? known.value.map((item) => item.path) : [root]
  const entries = 'value' in raw ? parseWorktreeList(raw.value) : undefined
  const found = new Map<string, BranchFolders>()
  const hidden = new Set<string>()
  for (const { path: folder, branch, prunable, bare } of entries ?? []) {
    if (!branch || bare) continue
    const name = comparable(folder)
    const path = available.find((item) => comparable(item) === name)
    // Einen unzugänglichen Ordner kann Git ebenfalls als verwaist melden (M2-91).
    if (prunable && 'value' in known && !path && absent.has(folder)) continue
    const row = found.get(branch) ?? { listed: new Set<string>(), present: new Set<AbsolutePath>() }
    row.listed.add(name)
    if (path && !prunable) row.present.add(path)
    else hidden.add(branch)
    found.set(branch, row)
  }
  const branches = new Map<string, AbsolutePath>()
  const confirmed = new Map<string, Set<AbsolutePath>>()
  const duplicateCheckouts = new Set<string>()
  for (const [branch, { listed, present }] of found) {
    if (present.size) confirmed.set(branch, present)
    if (listed.size > 1) duplicateCheckouts.add(branch)
    if (listed.size !== 1 || hidden.has(branch)) continue
    const [path] = present
    if (path) branches.set(branch, path)
  }
  return { branches, confirmed, duplicateCheckouts, hidden }
}
