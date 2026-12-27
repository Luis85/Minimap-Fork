/** Woraus die Suche vom Handy schöpft (remote-control/246): Board, Dateinamen und was am Rechner zuletzt offen war. */
import type { AbsolutePath } from '../../shared/brands'
import type { FileListChunk } from '../../shared/explorer'
import type { RecentItem } from '../../shared/recent-items'
import type { Feature, Ticket, WorkflowEpic } from '../../shared/workflow/model'

export interface MentionBoard {
  epics: readonly Pick<WorkflowEpic, 'id' | 'title'>[]
  features: readonly Pick<Feature, 'id' | 'title' | 'path' | 'sessions'>[]
  tickets: readonly Ticket[]
  /** Der Ordner der Tickets ließ sich nicht lesen. */
  unread: boolean
}

export interface MentionPlaces {
  board(root: AbsolutePath): Promise<MentionBoard>
  /** Meldet die Dateinamen in Stücken, die flachen Ordner zuerst; `.git` und `node_modules` fehlen. */
  files(root: AbsolutePath, report: (chunk: FileListChunk) => void, signal: AbortSignal): Promise<void>
  /** Ob es im Projekt an diesem Pfad eine Datei gibt; ein Pfad, der hinausführt, ist keine. */
  isFile(root: AbsolutePath, path: string): Promise<boolean>
  recent(root: AbsolutePath): readonly RecentItem[]
}
