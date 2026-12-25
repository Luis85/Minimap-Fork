/**
 * Bilder, die an einer noch nicht abgeschickten Nachricht hängen (remote-control/51), je Eingabefeld. Sie leben so lange wie
 * die Seite, damit der Weg zur Liste und zurück sie nicht verliert; der Speicher des Browsers wäre für sie zu klein.
 */
import { computed, inject, provide, reactive, ref, shallowReactive, type InjectionKey } from 'vue'
import { MAX_IMAGES } from '../../../../shared/remote/images'
import { copiedImages, isImage, pastesImages } from '../clipboard'
import { shrinkImage } from '../shrink-image'

type Problem = 'limit' | 'model' | 'unreadable' | 'none' | 'denied'
interface Store {
  /** Die Bilder je Eingabefeld, als `data:`-Adressen. */
  images: Map<string, readonly string[]>
  /** Vergisst die eines Feldes, ohne Angabe alle. */
  forget(place?: string): void
}
export const imagesKey: InjectionKey<Store> = Symbol('images')

/** Das Eingabefeld einer neuen Session; der Chat, den sie fortsetzt, hat ein eigenes. */
export const startPlace = (form: string): string => `start ${form}`

export function createImages(): Store {
  const images = shallowReactive(new Map<string, readonly string[]>())
  const forget = (place?: string) => void (place === undefined ? images.clear() : images.delete(place))
  return { images, forget }
}

/** Einmal je Seite (`use-page.ts`). */
export function provideImages(): Store {
  const store = createImages()
  provide(imagesKey, store)
  return store
}

/** `allowed`: ob das gewählte Modell Bilder liest. */
export function useImages(place: () => string, allowed: () => boolean) {
  const store = inject(imagesKey)
  if (!store) throw new Error('Keine Bilder: PhoneApp.vue stellt sie bereit.')
  const { images, forget } = store
  const list = computed(() => images.get(place()) ?? [])
  const reading = ref(false)
  const problem = ref<Problem>()

  async function add(files: readonly Blob[]): Promise<void> {
    if (reading.value) return
    problem.value = undefined
    const at = place()
    const found = files.filter(isImage)
    if (!allowed()) problem.value = 'model'
    else if (!found.length) problem.value = 'none'
    if (problem.value) return
    reading.value = true
    try {
      for (const file of found) {
        if ((images.get(at)?.length ?? 0) >= MAX_IMAGES) {
          problem.value = 'limit'
          return
        }
        const url = await shrinkImage(file)
        if (url === undefined) problem.value = 'unreadable'
        else images.set(at, [...(images.get(at) ?? []), url])
      }
    } finally {
      reading.value = false
    }
  }
  /** Aus der Zwischenablage, auf Knopfdruck: iOS bietet „Einfügen“ in einem Textfeld bei einem Bild nicht an. */
  async function paste(): Promise<void> {
    let found: Blob[]
    try {
      found = await copiedImages()
    } catch {
      problem.value = 'denied'
      return
    }
    await add(found)
  }
  function remove(index: number): void {
    problem.value = undefined
    const rest = list.value.filter((_, at) => at !== index)
    if (rest.length) images.set(place(), rest)
    else forget(place())
  }
  return reactive({
    list,
    reading,
    problem,
    /** Hängen Bilder an einem Modell, das sie nicht liest, geht die Nachricht nicht hinaus. */
    blocked: computed(() => reading.value || (list.value.length > 0 && !allowed())),
    allowed: computed(allowed),
    pastes: pastesImages(),
    add,
    paste,
    remove,
    /** Vergisst, was gerade hinausging; auch wenn inzwischen ein anderes Feld dasteht. */
    clear: forget
  })
}
export type ImageInput = ReturnType<typeof useImages>
