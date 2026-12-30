/** Woraus die Suche vom Handy schöpft (remote-control/246), zusammengesetzt aus Board, Dateien und „Zuletzt verwendet“. */
import { relativePath } from '../../../shared/workflow/paths'
import { listFiles } from '../../explorer'
import type { MentionPlaces } from '../../ports/mention-places'
import type { RecentItems } from '../../ports/recents'
import type { EnvironmentFiles } from '../../ports/environment-files'
import { workflowConfigOf, type BoardFeaturesParts } from '../../workflow'

/** Mehr Dateinamen hält der Rechner für ein Handy nicht im Speicher; es fehlen die tiefsten. */
const MOST_FILES = 200_000
/** Am Rechner stehen ihre Dateien hinter allen anderen; hier fehlen sie. */
const BURIED = /(^|\/)(\.git|node_modules)$/

export function mentionPlaces(
  parts: Pick<BoardFeaturesParts, 'board' | 'boardConfig'> & { files: EnvironmentFiles },
  recents: Pick<RecentItems, 'list'>
): MentionPlaces {
  const { files } = parts
  return {
    async board(root) {
      const { root: folder, epics } = await workflowConfigOf(parts, root)
      const { tickets, features, problem } = await parts.board.read(root, folder, undefined, { follows: true })
      return { epics, tickets, features, unread: !!problem }
    },
    files: (root, report, signal) =>
      listFiles(files, root, report, { limit: MOST_FILES, skip: (folder) => BURIED.test(folder), signal }),
    async isFile(root, path) {
      const entry = relativePath(path)
      return entry !== undefined && entry === path && (await files.kind(root, entry)) === 'file'
    },
    recent: (root) => recents.list(root)
  }
}
