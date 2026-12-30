/** Port „Letzter Stand“ (remote-control/142): womit die App zuletzt lief, für `app.updated`. */
import type { AppStand } from '../../shared/contract/events/app'

export interface LastStand {
  /** `null`: noch keiner. `undefined`: nicht lesbar. */
  read(): AppStand | null | undefined
  save(stand: AppStand): boolean
}
