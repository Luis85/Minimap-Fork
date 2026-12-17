import { ref, watch, type Ref } from 'vue'
import type { Session } from '../../../shared/session'
import { canOpen } from '../sessions/session-facts'
import { movedSessionId } from '../sessions/session-tree-rows'
import {
  renamedKeys,
  shellKey,
  type TreeNode as AnyTreeNode,
  type TreeRow as AnyTreeRow
} from '../sessions/session-tree'

type TreeNode = AnyTreeNode<Session>
type TreeRow = AnyTreeRow<Session>
type SessionRow = TreeRow & { node: Extract<TreeNode, { kind: 'session' }> }

/** Was Öffnen im Baum braucht; die Komponente reicht Stores, Ereignisse und den Baum herein. */
interface TreeOpenServices {
  sessions: () => readonly Session[] | undefined
  /** Hängt schon ein Terminal an der Session? Dann geht sie auch ohne bekannten Ort auf. */
  attached: (id: Session['id']) => boolean
  open: (session: Session) => void
  /** Zeigt ein Terminal in der Detailansicht; wahr, wenn es dort steht. */
  showShell: (id: string) => Promise<boolean>
  closeDrawer: () => void
  openShellHere: () => void
  focusKey: Ref<string | undefined>
  focusRow: (key: string | undefined) => void
  setOpen: (node: TreeNode, open: boolean) => void
  toggle: (row: TreeRow) => void
  hideTip: () => void
  /** Die Zeile, deren Tooltip gerade steht. */
  tipKey: () => string | undefined
  /** Bekommt eine Session eine neue ID, zieht der Baum mit um (Fokus, Zugeklapptes, Menü, Tooltip). */
  carry: (renamed: ReadonlyMap<string, string>) => void
}

/**
 * Öffnen aus dem Session-Baum (infrastructure/24): Eine Session geht im Vollbild auf, ein Terminal
 * in der Detailansicht, Überschriften klappen auf und zu. Lässt sich eine Session nicht
 * öffnen, zeigt ihre Zeile den Grund (`failedId`), bis sie weg ist oder sich öffnen lässt;
 * `failures` zählt mit, damit Vorleser auch einen wiederholten Fehlschlag melden. Bekommt
 * eine Session eine neue ID (Fortsetzen, `/bg`), wandert die alte in `replaces`; der Fehler
 * ihrer Zeile zieht mit um wie alles andere (`carry`).
 */
export function useSessionTreeOpen(services: TreeOpenServices) {
  const { focusKey } = services
  const failedId = ref<string>()
  const failures = ref(0)

  function openSession(session: Session): void {
    services.hideTip()
    if (!canOpen(session) && !services.attached(session.id)) {
      failedId.value = session.id
      failures.value++
      services.focusRow(`s:${session.id}`)
      return
    }
    failedId.value = undefined
    focusKey.value = `s:${session.id}`
    services.open(session)
  }

  /** Ein Terminal aus dem Baum öffnet sich in der Detailansicht. */
  function openShell(id: string): void {
    services.hideTip()
    failedId.value = undefined
    focusKey.value = shellKey(id)
    void services.showShell(id).then((shown) => shown && services.closeDrawer())
  }

  function newTerminal(node: TreeNode): void {
    services.setOpen(node, true)
    services.openShellHere()
    services.closeDrawer()
  }

  /** „Erneut versuchen“: Kennt Minimap den Ort inzwischen, geht sie auf. */
  function retry(sessionId: Session['id']): void {
    const session = services.sessions()?.find(({ id }) => id === sessionId)
    if (session) openSession(session)
    else failedId.value = undefined
  }

  /** Enter auf einer Zeile. */
  function activate(row: TreeRow): void {
    if (row.node.kind === 'session') openSession(row.node.session)
    else if (row.node.kind === 'shell') openShell(row.node.shell.id)
    else services.toggle(row)
  }

  /** Ein Klick; der Pfeil einer Session klappt nur. */
  function clicked(row: TreeRow, event: MouseEvent): void {
    focusKey.value = row.node.key
    const onChevron = (event.target as Element).closest('.chevron')
    if (row.node.kind === 'session' && !onChevron) openSession(row.node.session)
    else if (row.node.kind === 'shell') openShell(row.node.shell.id)
    else services.toggle(row)
  }

  /** Ist die Session weg oder lässt sie sich inzwischen öffnen, gilt ihr Fehler nicht mehr. */
  function dropStaleFailure(sessions: readonly Session[] | undefined): void {
    const failed = failedId.value && sessions?.find(({ id }) => id === failedId.value)
    if (failedId.value && (!failed || canOpen(failed))) failedId.value = undefined
  }

  watch(services.sessions, (sessions) => {
    const renamed = renamedKeys(sessions ?? [])
    if (renamed.size) {
      services.carry(renamed)
      failedId.value = movedSessionId(failedId.value, renamed)
    }
    dropStaleFailure(sessions)
  })

  /** Zeigt die Zeile darunter, warum sich ihre Session nicht öffnen ließ? */
  const failedHere = (row: TreeRow): row is SessionRow =>
    row.node.kind === 'session' && failedId.value === row.node.session.id

  /** Was die Zeile beschreibt: ihr Tooltip und, wenn sie nicht aufging, der Grund. */
  function describedBy(row: TreeRow): string | undefined {
    const ids = [services.tipKey() === row.node.key && 'session-tree-tip', failedHere(row) && 'session-tree-error']
    const present = ids.filter(Boolean)
    return present.length ? present.join(' ') : undefined
  }

  return {
    describedBy,
    failedId,
    failures,
    openSession,
    openShell,
    newTerminal,
    retry,
    activate,
    clicked,
    dropStaleFailure,
    failedHere
  }
}
