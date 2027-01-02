/** Board, Dateien und „Zuletzt verwendet“ eines Projekts im Speicher, für die Suche vom Handy (remote-control/246). */
import type { MentionBoard, MentionPlaces } from '@src/main/ports/mention-places'
import type { RecentItem } from '@src/shared/recent-items'

export function memoryMentions() {
  const board: { -readonly [K in keyof MentionBoard]: MentionBoard[K] } = {
    epics: [],
    features: [],
    tickets: [],
    unread: false
  }
  const files: string[] = []
  const recent: RecentItem[] = []
  const places: MentionPlaces = {
    board: async () => board,
    async files(_root, report) {
      report({ files: [...files], done: true, truncated: false, unreadable: 0 })
    },
    isFile: async (_root, path) => files.includes(path),
    recent: () => recent
  }
  return { board, files, recent, places }
}
