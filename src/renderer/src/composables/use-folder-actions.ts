import { computed, onMounted, ref } from 'vue'
import type { Environment } from '../../../shared/environment'
import { api } from '../app/api'
import { readableError } from '../errors/readable-error'
import { sandboxFailure, type ActionFailure } from '../start/start-page'
import { useSandboxStore } from '../stores/sandbox'
import { useMessages } from './use-i18n'
import { useSandboxRemoval } from './use-sandbox-removal'

/** Was der Ordnerumschalter tut: höchstens eines zugleich, mit einem Wort dafür und einem Hinweis, wenn es scheitert. */
export function useFolderActions(environment: () => Environment) {
  const t = useMessages()
  const sandboxes = useSandboxStore()
  /** Ein anderer Ordner öffnet sich oder der Ordnerdialog ist offen; beides meldet der Aufruf erst am Ende. */
  const busy = ref(false)
  /** Das Öffnen scheiterte: ein Hinweis unter dem Knopf, bis er geschlossen wird. */
  const failure = ref<ActionFailure>()
  /** Was gerade geschieht; nur mit `busy`. */
  const doing = ref<'opening' | 'creating' | 'checking' | 'removing'>('opening')
  const busyText = computed(() => {
    const { creating, removal: words } = t.value.sandbox
    return { opening: t.value.start.opening, creating, checking: words.checking, removing: words.removing }[doing.value]
  })
  const removal = useSandboxRemoval({
    changes: (path) => api.sandbox.changes(path),
    work: (path) => api.sandbox.work(path),
    remove: (path) => sandboxes.remove(path)
  })

  /** Das Löschen scheiterte, nachdem das Fenster schon zu war: Das neue nennt den Grund. */
  async function showRefusal(): Promise<void> {
    const reason = await sandboxes.takeRefusal().catch(() => null)
    if (reason) failure.value = { action: 'removeFailed', reason }
  }
  onMounted(() => {
    if (environment().sandbox) void showRefusal()
  })

  async function run(what: typeof doing.value, action: () => Promise<ActionFailure | undefined | void>): Promise<void> {
    if (busy.value) return
    doing.value = what
    busy.value = true
    failure.value = undefined
    try {
      failure.value = (await action()) ?? undefined
    } catch (error) {
      failure.value = { action: 'openFailed', error: readableError(error) }
    } finally {
      busy.value = false
    }
  }

  return {
    busy,
    failure,
    busyText,
    open: (path: string) => run('opening', () => api.environments.openBeside(path)),
    choose: () => run('opening', () => api.environments.chooseBeside()),
    createSandbox: () => run('creating', () => sandboxFailure(() => sandboxes.createBeside())),
    question: removal.question,
    askRemoval: () => run('checking', () => removal.ask(environment())),
    cancelRemoval: removal.cancel,
    /** Nach der Zustimmung; gelingt es, schließt sich dieses Fenster. */
    removeSandbox: () => run('removing', removal.remove)
  }
}
