import { computed, nextTick, onMounted, onUnmounted, ref, watch, type Ref } from 'vue'
import { followValue } from '../../../shared/contract/follow-value'
import type { RecentEnvironment } from '../../../shared/environment'
import type { SessionOverviews } from '../../../shared/session'
import { api } from '../app/api'
import { doingText, type SandboxDoing } from '../start/sandbox-texts'
import { startCards, type ActionFailure, type StartCard } from '../start/start-page'
import { useSandboxStore } from '../stores/sandbox'
import { useDomEvent } from './use-dom-event'
import { useMessages } from './use-i18n'
import { useOrphans } from './use-orphans'
import { useSandboxChanges } from './use-sandbox-changes'
import { useSandboxRemoval } from './use-sandbox-removal'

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
 * zuerst (sandbox-projekt/06). Dazu „Behalten …“ und „Löschen“ der verwaisten und „Sandbox löschen …“ an jeder anderen
 * (sandbox-projekt/08), samt Rückfrage.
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

  const removal = useSandboxRemoval()
  /** Die Sandboxes, die Minimap gerade löscht, auch auf Wunsch eines anderen Fensters. */
  const removing = ref<ReadonlySet<string>>(new Set())

  function doing(path: string): SandboxDoing | undefined {
    if (working.value?.path === path) return working.value.doing
    if (removing.value.has(path)) return 'removing'
    return removal.checking.value === path ? 'checking' : undefined
  }
  const t = useMessages()
  const doingNow = computed(() => {
    for (const { environment } of cards.value ?? []) {
      const now = doing(environment.path)
      if (now) return `${environment.name}: ${doingText(t.value, now)}`
    }
    return ''
  })

  let unfollow: (() => void)[] = []
  onMounted(() => {
    const followRemoving = followValue(
      (listener: (paths: string[]) => void) => api.sandbox.onRemovingChanged(listener),
      () => api.sandbox.removing(),
      (paths) => (removing.value = new Set(paths))
    )
    unfollow = [follow(), followRemoving]
  })
  onUnmounted(() => unfollow.forEach((stop) => stop()))

  /** Die verwaiste, deren „Löschen“ gerade fragt; verschwindet sie, schließt sich die Frage. */
  const askedPath = ref<string>()
  const asked = computed(() => {
    const orphan = cards.value?.find((card) => card.orphan !== undefined && card.orphan.path === askedPath.value)
    if (orphan) return { name: orphan.environment.name, path: orphan.environment.path, changes: orphan.changes }
    const { value } = removal.question
    return cards.value?.some(({ environment }) => environment.path === value?.path) ? value : undefined
  })

  let stopWaiting = (): void => {}
  onUnmounted(() => stopWaiting())

  /** Danach steht die Tastatur an derselben Stelle der Liste. */
  async function settle(path: string, act: (path: string) => Promise<ActionFailure | undefined>): Promise<void> {
    const index = cards.value?.findIndex(({ environment }) => environment.path === path) ?? 0
    failure.value = undefined
    failure.value = await act(path)
    await nextTick()
    focusEntry(index)
    stopWaiting()
    // Ihr Eintrag in „Zuletzt geöffnet“ geht erst mit der nächsten Liste und nähme den Fokus mit.
    stopWaiting = watch(
      cards,
      () => {
        if (cards.value?.some(({ environment }) => environment.path === path)) return
        stopWaiting()
        if (document.activeElement === document.body) focusEntry(index)
      },
      { flush: 'post' }
    )
  }

  return {
    cards,
    foreign,
    working,
    asked,
    /** Was Minimap gerade mit dieser Sandbox tut. */
    doing,
    /** Dasselbe Wort mit ihrem Namen, zum Vorlesen; leer, wenn nichts läuft. */
    doingNow,
    /** „Löschen“ einer verwaisten oder „Sandbox löschen …“. */
    async ask({ environment, orphan }: StartCard): Promise<void> {
      if (orphan) return void (askedPath.value = environment.path)
      failure.value = undefined
      failure.value = await removal.ask(environment)
    },
    cancel(): void {
      askedPath.value = undefined
      removal.cancel()
    },
    keep: (path: string) => settle(path, keep),
    /** Nach der Zustimmung in der Rückfrage. */
    remove(path: string): void {
      const orphaned = askedPath.value === path
      askedPath.value = undefined
      void settle(path, orphaned ? remove : removal.remove)
    }
  }
}
