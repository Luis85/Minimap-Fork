import { APP_FILES, type AppData } from '../../ports/app-data'
import type { PullRequestWatchStore } from '../../ports/pull-request-watch'

/** Anders als die übrigen Bestände ersetzbar: Ein beschädigter Stand kostet nur einen Vergleich, die Datei bleibt als Sicherung. */
export function jsonPullRequestWatch(data: Pick<AppData, 'readChecked' | 'setKey'>): PullRequestWatchStore {
  return {
    read(environment) {
      const read = data.readChecked(APP_FILES.pullRequestWatch)
      if (read.ok) return { value: read.value?.[environment] }
      return read.reason === 'corrupt' ? { value: undefined } : { reason: 'unavailable' }
    },
    write(environment, state) {
      try {
        return data.setKey(APP_FILES.pullRequestWatch, environment, state) !== false
      } catch {
        return false
      }
    }
  }
}
