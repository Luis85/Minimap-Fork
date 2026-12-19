import { computed } from 'vue'
import { safeParse } from 'valibot'
import { filledEntry } from '../../../shared/contract/values'
import type { NativeCapabilities } from '../../../shared/sessions/native-provider'
import { addReference } from '../sessions/native-references'
import { pageLabel, pageQuote, quickActions } from '../sessions/page-context'
import type { Draft } from '../stores/native-chat'
import { usePageContextStore } from '../stores/page-context'
import { useMessages } from './use-i18n'

type Reference = Draft['references'][number]

/** Was der Composer zuletzt als Seite angehängt hat; ein neues Senden ersetzt es durch den jetzigen Stand. */
const attached = new WeakSet<Reference>()

/**
 * Die sichtbare Seite im Composer der rechten Seitenleiste: Chip, Schnellaktionen und beim
 * Senden der Kontext als Verweise (die Datei der Seite und ein Zitat mit Seite und Zustand).
 */
export function usePageContext(draft: Draft, capabilities: () => NativeCapabilities | undefined) {
  const store = usePageContextStore()
  const messages = useMessages()
  const words = computed(() => messages.value.sidebar.pageContext)
  const label = computed(() => pageLabel(store.context, words.value))
  const actions = computed(() =>
    quickActions(store.context).map((key) => {
      const [title, prompt] = words.value.actions[key]
      return { key, title: title ?? key, prompt: prompt ?? '' }
    })
  )

  /** Hängt den jetzigen Stand der Seite an den Entwurf, kurz vor dem Senden. */
  function attach(): void {
    draft.references = draft.references.filter((item) => !attached.has(item))
    if (!store.included) return
    const context = store.context
    const items: Reference[] = [{ kind: 'quote', text: pageQuote(context, words.value) }]
    const entry = context.file === undefined ? undefined : safeParse(filledEntry, context.file)
    if (entry?.success && capabilities()?.features.references === 'confirmed')
      items.unshift({ kind: 'file', entry: entry.output })
    for (const item of items) {
      const known = draft.references.some((ref) => JSON.stringify(ref) === JSON.stringify(item))
      if (!known && addReference(draft.references, item)) attached.add(item)
    }
  }

  return {
    label,
    actions,
    included: computed({ get: () => store.included, set: (value: boolean) => (store.included = value) }),
    words,
    attach
  }
}
