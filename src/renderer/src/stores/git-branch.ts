import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { GitBranchStream } from '../../../shared/contract/git-watch'
import { followStream } from '../app/follow-stream'

/**
 * Der Git-Branch der Umgebung dieses Fensters. Ein Beobachter für alle, die ihn
 * zeigen (Statusleiste und Umschalter der Titelzeile, app-rahmen/29): Der erste
 * meldet sich an, der letzte lässt los.
 */
export const useGitBranchStore = defineStore('git-branch', () => {
  /** Der Branch, solange die Umgebung zu einem Repo gehört. */
  const branch = ref<string | null>(null)
  let users = 0
  let stop: (() => void) | undefined

  /** Beginnt zu beobachten; gibt zurück, was wieder loslässt. */
  function watch(): () => void {
    if (users++ === 0) {
      const seen = (now: { branch: string | null }) => (branch.value = now.branch)
      // Bricht der Strom ab, gilt der letzte Stand, bis er wieder beginnt.
      const handlers = { snapshot: seen, change: seen, failed: () => undefined }
      stop = followStream<GitBranchStream>('git.watch-branch', {}, handlers)
    }
    let released = false
    return () => {
      if (released) return
      released = true
      if (--users === 0) {
        stop?.()
        stop = undefined
        branch.value = null
      }
    }
  }

  return { branch, watch }
})
