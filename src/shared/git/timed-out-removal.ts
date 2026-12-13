/**
 * „Erneut versuchen“ nach einem Zeitlimit beim Entfernen (worktree-management/18):
 * `git worktree remove` lief zu lange und wurde beendet, der Ordner kann halb
 * gelöscht sein. Git hatte ihn vorher sauber genannt; was fehlt, hat Git selbst
 * gelöscht. Ohne Rückweg sagte jeder neue Versuch „nicht mehr sauber“. Reine
 * Entscheidung; Fälle in `fixtures/git/timed-out-removal.json`.
 */
import { parseCheckoutStatus } from './checkout-status'

/**
 * Nennt `git status --porcelain=v2 --branch -z` nur gelöschte Dateien, nichts
 * Neues, nichts Geändertes, nichts Vorgemerktes? Dann ihre Anzahl, sonst null.
 */
export function unstagedDeletions(output: string): number | null {
  if (!parseCheckoutStatus(output)) return null
  const entries = output.split('\0').filter((record) => record !== '' && !record.startsWith('# '))
  return entries.every((record) => record.startsWith('1 .D ')) ? entries.length : null
}

/** Was der neue Versuch frisch feststellt. */
interface RetryFacts {
  /** Führt Git den Worktree noch? */
  listed: boolean
  /** Liegt im Ordner noch die Datei `.git`, die ihn mit dem Repo verbindet? */
  linked: boolean
  /** Nur gelöschte Dateien? Ihre Anzahl oder null bei anderen Änderungen oder unlesbarem Status. */
  deletions: number | null
  /** Hält ihn etwas, auch eine freie Session (`heldAtAll`)? */
  held: boolean
  /** Gibt es andere Einträge, die `worktree prune` mitnähme? */
  otherPrunable: boolean
}

/**
 * Der nächste Schritt: `done` Git führt ihn nicht mehr (der Ordner ist weg),
 * `remove` noch sauber,
 * `force` `worktree remove --force` (nur gelöschte Dateien, sonst nichts),
 * `prune` die Datei `.git` fehlt, `worktree prune` nimmt nur diesen Eintrag;
 * sonst der Grund: `running` etwas hält ihn, `changed` darin ist etwas neu
 * oder geändert, oder `prune` nähme andere Einträge mit.
 */
export function retryStep({
  listed,
  linked,
  deletions,
  held,
  otherPrunable
}: RetryFacts): 'done' | 'remove' | 'force' | 'prune' | 'running' | 'changed' {
  if (!listed) return 'done'
  if (held) return 'running'
  if (!linked) return otherPrunable ? 'changed' : 'prune'
  if (deletions === null) return 'changed'
  return deletions === 0 ? 'remove' : 'force'
}
