/**
 * Bilder und Textdateien an einer noch nicht abgeschickten Nachricht (remote-control/51, 52), je Eingabefeld. Sie leben so
 * lange wie die Seite, damit der Weg zur Liste und zurück sie nicht verliert; der Speicher des Browsers wäre für sie zu klein.
 */
import { computed, inject, provide, reactive, ref, shallowReactive, type InjectionKey } from 'vue'
import { MAX_IMAGES, type RemoteFile } from '../../../../shared/remote/images'
import type { Attached } from '../api/sessions'
import { isImage } from '../clipboard'
import { readTextFile } from '../composer/read-text-file'
import { shrinkImage } from '../composer/shrink-image'
import type { FindScope, RemoteMentionRef } from '../../../../shared/remote/mentions'
import type { MentionStore } from '../mentions-store'
import { createMentionStore, useMentions } from './use-mentions'

type Problem = 'limit' | 'model' | 'unreadable' | 'file' | 'large'
interface Store {
  /** Die Bilder je Eingabefeld, als `data:`-Adressen. */
  images: Map<string, readonly string[]>
  files: Map<string, readonly RemoteFile[]>
  /** Die Einträge aus Minimap; anders als die Dateien überstehen sie ein Neuladen (`place-store.ts`). */
  mentions: MentionStore
  /** Vergisst die eines Feldes, ohne Angabe alle. */
  forget(place?: string): void
  /** Ob an irgendeinem Eingabefeld etwas hängt. */
  any(): boolean
  /** Zählt, wie oft alles vergessen wurde. */
  era(): number
}
export const imagesKey: InjectionKey<Store> = Symbol('images')

/** Das Eingabefeld einer neuen Session; der Chat, den sie fortsetzt, hat ein eigenes. */
export const startPlace = (form: string): string => `start ${form}`

export function createImages(): Store {
  const images = shallowReactive(new Map<string, readonly string[]>())
  const files = shallowReactive(new Map<string, readonly RemoteFile[]>())
  const mentions = createMentionStore()
  let era = 0
  function forget(place?: string): void {
    if (place === undefined) {
      era += 1
      images.clear()
      files.clear()
      mentions.clear()
      return
    }
    images.delete(place)
    files.delete(place)
    mentions.delete(place)
  }
  const any = (): boolean => [...images.values(), ...files.values()].some(({ length }) => length > 0)
  return { images, files, mentions, forget, any, era: () => era }
}

/** Einmal je Seite (`use-page.ts`). */
export function provideImages(): Store {
  const store = createImages()
  provide(imagesKey, store)
  return store
}

const without = <T>(list: readonly T[], index: number): T[] => list.filter((_, at) => at !== index)

/** Ob beim Neuladen Bilder oder Dateien verloren gingen; der Browser behält sie nicht. */
export function useAttached(): () => boolean {
  const store = inject(imagesKey)
  return () => !!store?.any()
}

/**
 * `allowed`: ob das gewählte Modell Bilder liest; ohne Antwort ist es noch offen, und nur das Senden wartet. `away`: Die
 * Nachricht ist unterwegs und zeigt sie selbst; das Eingabefeld ist so lange leer, wie sein Text. `scope`: worin sich
 * Einträge aus Minimap suchen lassen.
 */
export function useImages(
  place: () => string,
  allowed: () => boolean | undefined,
  away: () => boolean,
  scope: () => FindScope | undefined
) {
  const store = inject(imagesKey)
  if (!store) throw new Error('Keine Dateien: PhoneApp.vue stellt sie bereit.')
  const { images, files: texts, forget, era } = store
  const list = computed(() => (away() ? [] : (images.get(place()) ?? [])))
  const files = computed(() => (away() ? [] : (texts.get(place()) ?? [])))
  const count = computed(() => list.value.length + files.value.length)
  const mentions = useMentions(store.mentions, place, scope, away)
  const reading = ref(false)
  const problem = ref<Problem>()

  async function addImage(at: string, file: Blob, wanted: () => boolean): Promise<Problem | undefined> {
    if (allowed() === false) return 'model'
    const url = await shrinkImage(file)
    if (!wanted()) return undefined
    if (url === undefined) return 'unreadable'
    const held = images.get(at) ?? []
    if (!held.includes(url)) images.set(at, [...held, url])
    return undefined
  }
  async function addFile(at: string, file: Blob, wanted: () => boolean): Promise<Problem | undefined> {
    const held = texts.get(at) ?? []
    const read = await readTextFile(file, held)
    if (!wanted()) return undefined
    if ('reason' in read) return read.reason
    texts.set(at, [...held, read])
    return undefined
  }
  async function add(found: readonly Blob[]): Promise<void> {
    if (reading.value) return
    problem.value = undefined
    const at = place()
    const began = era()
    // Inzwischen entkoppelt: Nichts davon bleibt.
    const wanted = (): boolean => era() === began
    const full = (): boolean => (images.get(at)?.length ?? 0) + (texts.get(at)?.length ?? 0) >= MAX_IMAGES
    reading.value = true
    try {
      for (const file of found) {
        if (!wanted()) return
        if (full()) {
          problem.value = 'limit'
          return
        }
        problem.value = (await (isImage(file) ? addImage : addFile)(at, file, wanted)) ?? problem.value
      }
    } finally {
      reading.value = false
    }
  }
  function remove(index: number): void {
    problem.value = undefined
    images.set(place(), without(list.value, index))
  }
  function removeFile(index: number): void {
    problem.value = undefined
    texts.set(place(), without(files.value, index))
  }
  /**
   * Übergibt, was gerade dranhängt. Kam es an, vergisst das Feld es, auch wenn inzwischen ein anderes dasteht; `lost` nimmt
   * die Einträge entgegen, die es nicht mehr gibt.
   */
  async function handOver(
    deliver: (attached: Attached, lost: (missing: readonly RemoteMentionRef[]) => void) => Promise<boolean>
  ): Promise<boolean> {
    const at = place()
    const attached = { images: list.value, files: files.value, mentions: mentions.list }
    const sent = await deliver(attached, (missing) => mentions.lose(missing, at))
    if (sent) forget(at)
    return sent
  }
  return reactive({
    list,
    files,
    mentions,
    /** Bilder und Dateien zusammen. */
    count,
    reading,
    problem,
    /** Hängen Bilder an einem Modell, das sie nicht liest, geht die Nachricht nicht hinaus. */
    blocked: computed(() => reading.value || mentions.lost || (list.value.length > 0 && !allowed())),
    allowed: computed(allowed),
    /** Mehr nimmt eine Nachricht nicht. */
    full: computed(() => count.value >= MAX_IMAGES),
    add,
    remove,
    removeFile,
    handOver
  })
}
export type ImageInput = ReturnType<typeof useImages>
