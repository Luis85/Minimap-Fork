/**
 * Worktrees, Prüfung und Einrichtung lesen, für jeden Aufrufer (git/12): die Fragen der Ansicht eines Worktrees ohne
 * Fenster, je Umgebung und Aufrufer. Es zählen die Worktrees, die Git jetzt für die Umgebung nennt; jeder andere Pfad ist
 * `unknown`. Was ein anderer als der Besitzer nicht sehen darf, entscheidet `repositoryView`: Es fehlt in Listen, und ein
 * genannter Pfad dorthin ist `outside-scope`. Der Inhalt einer Datei mit Zugangsdaten ist `credential-file`.
 */
import { join } from 'node:path'
import type { AbsolutePath } from '../../shared/brands'
import type { ReviewDiffRequest } from '../../shared/git/review-diff'
import type { WorktreeDiffTarget } from '../../shared/git/worktree-diff'
import type { PathPlatform } from '../../shared/path-containment'
import { agentView, type PathCaller } from '../ports/data-folder'
import type { GitCli } from '../ports/git-cli'
import type { GitFiles, WorktreeFiles } from '../ports/git-files'
import type { FileReviewStore } from '../ports/review-profile'
import { credentialFile } from './covered-files'
import { readingFiles } from './git-folders'
import { readMarkdownHead } from './markdown-head'
import type { RepositoryView } from '../ports/repository-view'
import { repositoryView } from './repository-view'
import type { SetupApprovals } from './setup-approval'
import { worktreeFileInside } from './worktree-details'
import type { WorktreeSeen } from './worktree-reads'
import type { Worktrees } from './worktree-watch'

export interface WorktreeReadingParts {
  cli: Pick<GitCli, 'headEntry' | 'readBlob'>
  files: GitFiles & WorktreeFiles
  platform: PathPlatform
  worktrees: Pick<Worktrees, 'asked' | 'cleanUpPreview' | 'removeEntriesPreview' | 'follow' | 'looked' | 'rootsOf'>
  /** Die angenommenen Fassungen der Prüfung im Profil. */
  reviews: Pick<FileReviewStore, 'read'>
  approvals: Pick<SetupApprovals, 'commandsOf'>
}

const outside = { ok: false, reason: 'outside-scope' } as const
const unknownWorktree = { reason: 'unknown-worktree' } as const
const noFile = { reason: 'not-found' } as const

export function createWorktreeReading(parts: WorktreeReadingParts) {
  const { worktrees, platform } = parts

  return (environment: AbsolutePath, viewer: PathCaller) => {
    const files = agentView(parts.files, viewer)
    const viewed = (): Promise<RepositoryView | undefined> => repositoryView(environment, { files, platform }, viewer)

    /**
     * Beginnt eine Frage zum Worktree `path`, mit `null` zum Hauptordner; ein genannter Pfad `file` darf nicht zu sein.
     * `seen` fehlt für den Besitzer: Er sieht alles.
     */
    async function ask<T>(
      path: string | null,
      file: string | undefined,
      read: (seen: WorktreeSeen | undefined, view: RepositoryView) => Promise<T>
    ) {
      const view = await viewed()
      const at = await view?.at(path)
      if (!view || !at || (file !== undefined && (await at.shut(file)))) return outside
      return read(
        view.whole ? undefined : { files: readingFiles(files, at.closed), open: at.open, credentials: at.credentials },
        view
      )
    }

    /** Nennt der Kern `path` als Worktree der Umgebung? Nach dem ersten Blick: Vorher kennte er keinen. */
    async function knows(path: string): Promise<boolean> {
      const following = worktrees.follow(environment)
      try {
        await worktrees.looked(environment)
        return worktrees.rootsOf(environment).includes(path)
      } finally {
        following.dispose()
      }
    }

    return {
      details: (path: string | null) =>
        ask(path, undefined, (seen) => worktrees.asked(seen).details(environment, path)),
      diff: (target: WorktreeDiffTarget) =>
        ask(target.worktree, target.path, (seen) => worktrees.asked(seen).diff(environment, target)),
      commit: (worktree: string, hash: string) =>
        ask(worktree, undefined, (seen) => worktrees.asked(seen).commitContent(environment, worktree, hash)),
      reviewText: (input: ReviewDiffRequest) =>
        ask(input.path, input.file, (seen) => worktrees.asked(seen).reviewText(environment, input)),
      reviewDiff: (input: ReviewDiffRequest) =>
        ask(input.path, input.file, (seen) => worktrees.asked(seen).reviewDiff(environment, input)),
      /** Gibt es diese Datei in einem bekannten Worktree, ohne ihn über einen Verweis zu verlassen? Auch Programmcode. */
      fileToShow: (path: string, file: string) =>
        ask(path, file, async () => {
          if (!(await knows(path))) return unknownWorktree
          return (await worktreeFileInside(path, file, { files, platform })) === undefined
            ? noFile
            : { ok: true as const }
        }),
      cleanUpPreview: (path: string) =>
        ask(path, undefined, (seen) => worktrees.cleanUpPreview(environment, path, seen?.open)),
      async removeEntriesPreview() {
        const view = await viewed()
        if (!view) return outside
        const found = await worktrees.removeEntriesPreview(environment)
        if (!found.ok || view.whole) return found
        const shut = await Promise.all(found.entries.map(({ path }) => view.shutFolder(path)))
        return { ok: true as const, entries: found.entries.filter((_, index) => !shut[index]) }
      },
      /** Die angenommenen Dateien eines Tickets; die Leseposition gehört der Ansicht (E122). */
      fileReview: ({ ticket, worktree }: { ticket: string; worktree: string }) =>
        ask(worktree, ticket, async (seen, view) => {
          if (await view.shutEntry(ticket)) return outside
          const saved = parts.reviews.read(environment, { ticket, worktree })
          if (saved && 'reason' in saved) return saved
          const accepted = saved?.accepted ?? []
          return { accepted: seen ? await seen.open(accepted) : accepted }
        }),
      /** `path` gilt ab der Umgebung, auch wenn sie nur ein Unterordner des Repositorys ist. */
      async markdownHead(path: string) {
        const view = await viewed()
        if (!view || (await view.shutEntry(path))) return outside
        if (await files.dataFolder?.credentials(join(environment, path), viewer, { projects: [environment] }))
          return credentialFile
        return readMarkdownHead(files, parts.cli, environment, path)
      },
      /** Die zugelassenen Befehle der Einrichtung aus dem Profil; `null`, solange der Nutzer keine zuließ. */
      setupApproval: () => ({ commands: parts.approvals.commandsOf(environment) ?? null })
    }
  }
}

export type WorktreeReadings = ReturnType<typeof createWorktreeReading>
