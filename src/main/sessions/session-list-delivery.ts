import type { AbsolutePath } from '../../shared/brands'
import type { SessionList } from '../../shared/session'
import { sessions as contract } from '../../shared/contract/sessions'
import { publish } from '../page/publish'
import type { WindowConnection } from '../ports/connection'

export function sessionListDelivery() {
  // Vor der ersten Abfrage hat das Fenster noch keinen Strom.
  const streams = new Map<(list: SessionList) => void, AbsolutePath>()
  function onList(root: AbsolutePath, notify: (list: SessionList) => void) {
    streams.set(notify, root)
    return { dispose: () => void streams.delete(notify) }
  }
  function reportList(page: WindowConnection, path: AbsolutePath, list: SessionList) {
    let delivered = false
    for (const [notify, root] of streams)
      if (root === path) {
        notify(list)
        delivered = true
      }
    if (!delivered) publish(page, contract.changed, list)
  }
  return { onList, reportList }
}
