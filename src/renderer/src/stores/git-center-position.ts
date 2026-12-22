import { defineStore } from 'pinia'
import type { HistoryScope } from '../../../shared/git/explore'

interface Position {
  scope: HistoryScope
  query: string
  hash: string | undefined
  pinned: string
  count: number
  scroll: number
}
/** Nur die Auswahl dieses Fensters behalten, keine Diffs, Freigaben oder Entwürfe. */
export const useGitCenterPosition = defineStore('git-center-position', () => {
  const positions = new Map<string, Position>()
  return {
    read: (folder: string) => positions.get(folder),
    save(folder: string, value: Position) {
      if (folder) positions.set(folder, value)
    }
  }
})
