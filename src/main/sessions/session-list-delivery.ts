import { isDeepStrictEqual } from 'node:util'
import type { AbsolutePath } from '../../shared/brands'
import type { SessionList, SessionOverviews } from '../../shared/session'
import { sessions as contract } from '../../shared/contract/sessions'
import { publish } from '../page/publish'
import { createStateSource } from '../page/state-source'
import type { WindowConnection } from '../ports/connection'

/**
 * Die Sessions auf dem Weg in die Fenster. Steht dort schon genau dasselbe, geht nichts hinaus (remote-control/350): Ein
 * Fenster müsste sonst jede Zeile vergleichen, bei jeder Änderung, auch wenn sie keine Session von ihm betrifft.
 */
export function sessionListDelivery() {
  /** Der letzte Stand je Seite, ohne seinen Zähler. */
  const sent = new Map<number, object>()
  function isNew(page: WindowConnection, value: object): boolean {
    // Endet beim ersten Unterschied; den gibt es fast immer.
    if (isDeepStrictEqual(sent.get(page.pageId), value)) return false
    sent.set(page.pageId, value)
    return true
  }
  const streams = createStateSource<[path: AbsolutePath, list: SessionList, received: () => void]>()
  function onList(root: AbsolutePath, notify: (list: SessionList) => void) {
    return streams.on((path, list, received) => {
      if (root !== path) return
      notify(list)
      received()
    })
  }
  function reportList(page: WindowConnection, path: AbsolutePath, list: SessionList) {
    if (!isNew(page, { ...list, revision: undefined, path })) return
    let delivered = false
    streams.emit(path, list, () => {
      delivered = true
    })
    // Vor der ersten Abfrage hat das Fenster noch keinen Strom.
    if (!delivered) publish(page, contract.changed, list)
  }
  function reportOverviews(page: WindowConnection, overviews: SessionOverviews) {
    if (isNew(page, overviews)) publish(page, contract.overviewsChanged, overviews)
  }
  /** Ein Fenster kann einen anderen Stand haben, etwa weil es selbst fragte: Der nächste geht in jedem Fall hinaus. */
  const sendAnyway = () => sent.clear()
  return { onList, reportList, reportOverviews, sendAnyway }
}
