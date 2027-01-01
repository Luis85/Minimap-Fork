/** Der Stand, mit dem die App zuletzt lief (remote-control/142): `userData/last-stand.json`. */
import * as v from 'valibot'
import { appStand } from '../../../shared/contract/events/app'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { LastStand } from '../../ports/last-stand'
import { contentOf, writeFailure } from '../../ports/stored-content'

const stored = v.object({ stand: appStand })

export function jsonLastStand(data: Pick<AppData, 'read' | 'setKey'>): LastStand {
  const file = APP_FILES.lastStand
  return {
    read() {
      const read = data.read(file)
      if (!read.ok) return undefined
      const known = v.safeParse(stored, contentOf(read))
      return known.success ? known.output.stand : null
    },
    save: (stand) => !writeFailure(data.setKey(file, 'stand', stand))
  }
}
