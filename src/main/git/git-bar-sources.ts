/**
 * Woraus die Git-Leiste liest und wie sie antwortet (git/06, git/08): die rohen Ports, die Sicht des Aufrufers und der
 * gemeinsame Anfang jeder Frage, der oberste Ordner des Checkouts.
 */
import type { CREDENTIAL_FILE } from '../../shared/credential-files'
import type { GitBarReason } from '../../shared/git/git-bar'
import { locateGit } from '../../shared/git/git-location'
import type { PathPlatform } from '../../shared/path-containment'
import type { GitBarCli, GitCli, GitRun } from '../ports/git-cli'
import type { GitFiles } from '../ports/git-files'
import { pathRulesFor } from '../platform'
import { WHOLE_REPOSITORY, type RepositoryView } from '../ports/repository-view'

/** Was die Leiste von außen braucht. */
export interface GitBarSources {
  cli: GitBarCli &
    Pick<
      GitCli,
      | 'status'
      | 'listIgnored'
      | 'publishedRefs'
      | 'changedFiles'
      | 'fileDiff'
      | 'countCommits'
      | 'pushRemotes'
      | 'pushConfig'
      | 'pushTargets'
      | 'pushUrls'
    >
  files: GitFiles
  /** Die Pfadregeln, nach denen der Checkout gesucht wird. */
  platform: PathPlatform
  /** Eine Textdatei an einem absoluten Pfad, höchstens `maxBytes`; nichts, wenn sie fehlt, zu groß oder kein Text ist. */
  readText(target: string, maxBytes: number): Promise<string | undefined>
  /** Eine Textdatei innerhalb von `root`, höchstens `maxBytes`; folgt keinen Verknüpfungen nach außen. */
  readInside?(root: string, relative: string, maxBytes: number): Promise<string | undefined>
  /** Was der Aufrufer sehen darf (git/08); ohne Angabe alles. */
  view?: RepositoryView
}

/** Gründe, die nur ein anderer als der Besitzer bekommt: Der genannte Pfad ist zu, oder die Datei enthält Zugangsdaten. */
type ShutReason = 'outside-scope' | typeof CREDENTIAL_FILE
/** Der Wert oder ein Grund. */
export type Answer<T> = ({ ok: true } & T) | { ok: false; reason: GitBarReason | ShutReason }

/** Der Grund zu einem Lauf, der nichts Lesbares brachte: Git fehlt, oder es sagte etwas anderes. */
export const reasonOf = (run: GitRun): GitBarReason => ('reason' in run && run.reason === 'missing' ? 'missing' : 'git')

/** Startet `read` im obersten Ordner; ohne Repo `no-repo`. */
export async function inCheckout<T>(
  environment: string,
  { files, platform }: Pick<GitBarSources, 'files' | 'platform'>,
  read: (top: string, gitDir: string | undefined) => Promise<Answer<T>>
): Promise<Answer<T>> {
  const location = await locateGit(environment, files, pathRulesFor(platform)).catch(() => undefined)
  return location ? read(location.folder, location.gitDir) : { ok: false, reason: 'no-repo' }
}

/** Die Sicht des Aufrufers; ohne Angabe die des Besitzers. */
export const viewOf = ({ view }: Pick<GitBarSources, 'view'>): RepositoryView => view ?? WHOLE_REPOSITORY

export const outside = { ok: false, reason: 'outside-scope' } as const
