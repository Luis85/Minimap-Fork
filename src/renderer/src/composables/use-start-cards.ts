import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import type { RecentEnvironment } from '../../../shared/environment'
import type { SessionOverviews } from '../../../shared/session'
import { api } from '../app/api'
import { startCards, type ActionFailure } from '../start/start-page'
import { useSandboxStore } from '../stores/sandbox'
import { useDomEvent } from './use-dom-event'
import { useOrphans } from './use-orphans'
import { useSandboxChanges } from './use-sandbox-changes'

interface StartCardsPage {
  environments: Readonly<Ref<RecentEnvironment[] | undefined>>
  overviews: Readonly<Ref<SessionOverviews>>
  /** Der Hinweis über der Liste. */
  failure: Ref<ActionFailure | undefined>
  /** Setzt die Tastatur auf den Eintrag an dieser Stelle; ist der Nutzer woanders, bleibt sie dort. */
  focusEntry: (index: number) => void
}

/**
 * Die Karten der Startseite: jede Umgebung mit Übersicht und Änderungen, soweit es sie schon gibt, verwaiste Sandboxes
 * zuerst (sandbox-projekt/06). Dazu „Behalten …“ und „Löschen“ der verwaisten samt Rückfrage.
 */
export function useStartCards({ environments, overviews, failure, focusEntry }: StartCardsPage) {
  /** Erst nach der Liste; wer aus einer Sandbox zurückkommt, sieht ihren neuen Stand. */
  const { changes, load: loadChanges } = useSandboxChanges((path) => api.sandbox.changes(path))
  const { orphans, foreign, working, look, follow, keep, remove } = useOrphans({
    subscribe: (listener) => api.sandbox.onOrphansChanged(listener),
    request: () => api.sandbox.orphans(),
    foreignWriter: (path) => api.sandbox.foreignWriter(path),
    keep: (path) => useSandboxStore().keepOrphan(path),
    remove: (path) => useSandboxStore().removeOrphan(path)
  })
  const cards = computed(() => startCards(environments.value, overviews.value, changes.value, orphans.value))
  const readChanges = () => void loadChanges(cards.value?.map(({ environment }) => environment))
  watch([environments, orphans], readChanges)
  watch(orphans, () => void look())
  useDomEvent('window', 'focus', () => {
    readChanges()
    void look()
  })

  let unfollow: (() => void) | undefined
  onMounted(() => (unfollow = follow()))
  onUnmounted(() => unfollow?.())

  /** Die Sandbox, deren „Löschen“ gerade fragt; verschwindet sie, schließt sich die Frage. */
  const askedPath = ref<string>()
  const asked = computed(() =>
    cards.value?.find(({ orphan }) => orphan !== undefined && orphan.path === askedPath.value)
  )

  /** Danach steht die Tastatur an derselben Stelle der Liste. */
  async function settle(path: string, act: typeof keep): Promise<void> {
    const index = cards.value?.findIndex(({ environment }) => environment.path === path) ?? 0
    failure.value = undefined
    failure.value = await act(path)
    await nextTick()
    focusEntry(index)
  }

  return {
    cards,
    foreign,
    working,
    asked,
    ask: (path?: string): void => void (askedPath.value = path),
    keep: (path: string) => settle(path, keep),
    /** Nach der Zustimmung in der Rückfrage. */
    remove(path: string): void {
      askedPath.value = undefined
      void settle(path, remove)
    }
  }
}
