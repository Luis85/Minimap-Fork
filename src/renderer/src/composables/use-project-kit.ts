/**
 * Vom Knopf zum geschriebenen Projekt-Kit (geteilte-domaene/11): „Einrichten …“ oder „Entfernen …“ holt den Diff, erst die
 * Antwort darin ändert die Datei, gegen den gezeigten Stand. Hat sie sich inzwischen geändert, bleibt der Diff offen und
 * zeigt den neuen Stand.
 */
import { computed, onMounted, ref, shallowRef } from 'vue'
import { needsReplace, type KitAction, type KitStatus } from '../../../shared/project-kit/install'
import { useProjectKitStore } from '../stores/project-kit'
import { createBusy } from './use-busy'

type Store = ReturnType<typeof useProjectKitStore>
type Preview = Extract<Awaited<ReturnType<Store['preview']>>, { value: unknown }>['value']

/** Der offene Diff: für welche Aktion und gegen welchen Stand. */
interface Asking {
  action: KitAction
  status: KitStatus
  token: string
  view: Preview['diff']
}

export function useProjectKit() {
  const store = useProjectKitStore()
  const asking = shallowRef<Asking | undefined>()
  /** Warum die letzte Antwort nichts änderte. */
  const failure = ref<string | undefined>()
  const changed = ref(false)
  const { busy, run } = createBusy()
  onMounted(() => void store.load())

  /** Holt den Diff; geht das nicht, steht der Grund da und keiner ist offen. */
  async function fetched(action: KitAction): Promise<Asking | undefined> {
    const shown = await store.preview(action)
    if ('reason' in shown) {
      failure.value = shown.reason
      await store.load()
      return undefined
    }
    const { status, token, diff } = shown.value
    return { action, status, token, view: diff }
  }

  async function ask(action: KitAction): Promise<void> {
    const shown = await run(() => {
      failure.value = undefined
      changed.value = false
      return fetched(action)
    })
    // Erst nach dem Riegel: Der Diff setzt beim Öffnen den Fokus auf „Abbrechen“, das darf dann nicht gesperrt sein.
    if (shown) asking.value = shown
  }

  const confirm = () =>
    run(async () => {
      const open = asking.value
      if (!open) return
      const { action, status, token } = open
      const answer = await store.change(action, { token, replace: needsReplace(status, action) })
      if ('reason' in answer && answer.reason === 'revision-changed') {
        changed.value = true
        asking.value = await fetched(action)
        return
      }
      asking.value = undefined
      if ('reason' in answer) failure.value = answer.reason
    })

  function close(): void {
    asking.value = undefined
  }

  return { status: computed(() => store.status), asking, failure, changed, busy, ask, confirm, close }
}
