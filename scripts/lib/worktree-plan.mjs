// Reine Auswertung für `npm run worktree:*` (scripts/dev/worktree.mjs): Ordnername aus dem Branch,
// `git worktree list --porcelain` lesen und Kandidaten zum Aufräumen wählen.

/**
 * Der Ordnername unter `.claude/worktrees/` für einen Branch: derselbe Name, `/` wird `-`.
 * So zeigt der Ordner, zu welchem Branch er gehört (`feature/workflows-29` → `feature-workflows-29`).
 * Ergibt der Name nichts Gültiges, kommt `undefined`.
 * @param {string} branch
 * @returns {string | undefined}
 */
export function worktreeFolder(branch) {
  const name = branch
    .replace(/^refs\/heads\//, '')
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
  return name && name !== '..' ? name.slice(0, 80) : undefined
}

/**
 * Liest `git worktree list --porcelain`. Der erste Eintrag ist der Hauptcheckout.
 * @param {string} text
 * @returns {{ path: string, head: string, branch?: string, detached: boolean, locked: boolean, prunable: boolean, main: boolean }[]}
 */
export function parseWorktrees(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\n+/)
    .map((block) => block.split('\n').filter(Boolean))
    .filter((lines) => lines[0]?.startsWith('worktree '))
    .map((lines, index) => {
      const value = (key) => lines.find((line) => line === key || line.startsWith(key + ' '))
      const branch = value('branch')?.slice('branch refs/heads/'.length)
      return {
        path: (lines[0] ?? '').slice('worktree '.length),
        head: value('HEAD')?.slice('HEAD '.length) ?? '',
        ...(branch ? { branch } : {}),
        detached: Boolean(value('detached')),
        locked: Boolean(value('locked')),
        prunable: Boolean(value('prunable')),
        main: index === 0
      }
    })
}

/**
 * Worktrees, die sich gefahrlos entfernen lassen: nur unter `root` (`.claude/worktrees/` des Hauptcheckouts, nie die
 * Worktrees anderer Werkzeuge), nicht der eigene, nicht gesperrt, ohne Änderungen, nicht kürzlich benutzt und mit einem
 * HEAD, der schon im Basisbranch liegt. `facts` liefert je Pfad, was nur git weiß: `dirty` (offene Änderungen),
 * `merged` (HEAD im Basisbranch) und `recent` (Index in den letzten Stunden geändert, etwa von einer laufenden Sitzung).
 * @param {ReturnType<typeof parseWorktrees>} worktrees
 * @param {{ root: string, current: string, facts: (path: string) => { dirty: boolean, merged: boolean, recent: boolean } }} context
 * @returns {{ path: string, branch?: string, reason: 'merged' | 'prunable' }[]}
 */
export function tidyCandidates(worktrees, context) {
  /** @param {{ dirty: boolean, merged: boolean, recent: boolean }} facts */
  const candidate = (facts) => !facts.dirty && !facts.recent && facts.merged
  const norm = (p) => p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()
  const root = norm(context.root) + '/'
  /** @type {{ path: string, branch?: string, reason: 'merged' | 'prunable' }[]} */
  const result = []
  for (const tree of worktrees) {
    if (tree.main || tree.locked || !norm(tree.path).startsWith(root) || norm(tree.path) === norm(context.current))
      continue
    const reason = tree.prunable ? 'prunable' : candidate(context.facts(tree.path)) ? 'merged' : undefined
    if (reason)
      result.push(tree.branch ? { path: tree.path, branch: tree.branch, reason } : { path: tree.path, reason })
  }
  return result
}
