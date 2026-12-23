/**
 * Die Seite, zu der das Whiteboard über der App gehört (app-whiteboards/06): ihr Schlüssel, ihr Titel und der Weg zu
 * einer gespeicherten. Eine Seite kommt nur nach vorn, wenn es sie heute ganz gibt; nichts startet dabei.
 */
import { computed, watch } from 'vue'
import type { SessionId } from '../../../shared/brands'
import type { StoredWindowTab } from '../../../shared/contract/stored-tabs'
import { sessionByAnyId } from '../../../shared/session'
import type { WhiteboardPage } from '../../../shared/whiteboard/saved'
import { fromStored, toStored } from '../frame/layout-memory'
import { tabTitle } from '../frame/tab-bar'
import { contentsOf, type View } from '../frame/view-history'
import { useSessionsStore } from '../stores/sessions'
import { useViewStore } from '../stores/view'
import { BLANK_PAGE, useWhiteboardStore } from '../stores/whiteboard'
import { useWorkspaceLibraryStore } from '../stores/workspace-library'
import { pageFromStored, pageKey, pageToStored, type Page } from '../whiteboard/page'
import { useMessages } from './use-i18n'
import { usePageExists } from './use-page-exists'
import { useTabNames } from './use-tab-names'
import { useWorkspaceRestore } from './use-workspace-restore'

export function useWhiteboardPage() {
  const t = useMessages()
  const names = useTabNames()
  const store = useWhiteboardStore()
  const view = useViewStore()
  const sessions = useSessionsStore()
  const library = useWorkspaceLibraryStore()
  const pages = usePageExists()
  const restore = useWorkspaceRestore()

  const today = (id: SessionId): SessionId => sessionByAnyId(sessions.sessions ?? [], id)?.id ?? id
  const keyOf = (page: Page): string => pageKey(page, today)
  const current = computed((): Page => ({ view: view.view, workspaceId: view.frontTab?.workspaceId }))
  const currentKey = computed(() => keyOf(current.value))
  const key = computed(() => (store.blank ? BLANK_PAGE : currentKey.value))
  watch(currentKey, (now) => store.visit(now, current.value, keyOf), { immediate: true, flush: 'sync' })

  /** Was die Datei über die gezeigte Seite sagt. */
  function describe(): WhiteboardPage {
    const tab = view.tabList.find(({ front }) => front)
    const stored = pageToStored(current.value)
    return {
      key: currentKey.value,
      title: tab ? tabTitle(tab, t.value, names) : t.value.whiteboard.board,
      ...(stored && { view: stored })
    }
  }

  /** Der Schlüssel einer gespeicherten Seite, wie er heute lautet. */
  function keyOfStored(stored: StoredWindowTab): string | undefined {
    const page = pageFromStored(stored)
    return page && keyOf(page)
  }

  /** Öffnet eine Anordnung nur, wenn jeder Inhalt noch da ist; eine Session wie nach dem Neustart. */
  async function openLayout(target: Extract<View, { kind: 'open' }>): Promise<void> {
    const stored = toStored(target.layout, false)
    if (!stored) return
    const layout = fromStored(stored, 1, (await restore(stored)).resolve)
    if (!layout) return
    const page: View = { kind: 'open', layout }
    if (keyOf({ view: page }) !== keyOf({ view: target })) return
    const [content, ...others] = contentsOf(page)
    if (content && !others.length) await view.openInNewTab({ content })
    else await view.navigate({ type: 'workspace-tab', layout })
  }

  async function openPage({ view: target, workspaceId }: Page): Promise<void> {
    if (workspaceId !== undefined) await library.openView(workspaceId)
    else if (target.kind === 'open') await openLayout(target)
    else if (pages.exists(target)) await view.openInNewTab({ view: target })
  }

  /** Bringt die Seite nach vorn, in ihrem Tab oder einem neuen. `false`: Es gibt sie nicht mehr. */
  async function reach(stored: StoredWindowTab): Promise<boolean> {
    const page = pageFromStored(stored)
    if (!page) return false
    const wanted = keyOf(page)
    const tab = view.tabList.find((one) => keyOf(one) === wanted)
    if (tab) await view.showTab(tab.id)
    else await openPage(page)
    return currentKey.value === wanted
  }

  return { key, describe, keyOfStored, reach }
}

export type WhiteboardPageAccess = ReturnType<typeof useWhiteboardPage>
