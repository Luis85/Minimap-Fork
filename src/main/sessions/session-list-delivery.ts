import type { AbsolutePath } from '../../shared/brands'
import type { SessionList } from '../../shared/session'
import { sessions as contract } from '../../shared/contract/sessions'
import { publish } from '../page/publish'
import { createStateSource } from '../page/state-source'
import type { WindowConnection } from '../ports/connection'

export function sessionListDelivery() {
  const streams = createStateSource<[path: AbsolutePath, list: SessionList, received: () => void]>()
  function onList(root: AbsolutePath, notify: (list: SessionList) => void) {
    return streams.on((path, list, received) => {
      if (root !== path) return
      notify(list)
      received()
    })
  }
  function reportList(page: WindowConnection, path: AbsolutePath, list: SessionList) {
    let delivered = false
    streams.emit(path, list, () => {
      delivered = true
    })
    // Vor der ersten Abfrage hat das Fenster noch keinen Strom.
    if (!delivered) publish(page, contract.changed, list)
  }
  return { onList, reportList }
}
