/** Was über die Anhänge einer Nachricht dasteht, und was ein Screenreader davon hört. */
import { computed } from 'vue'
import type { Refusal } from './use-attach'
import type { ImageInput } from './use-images'
import { useRemoteText } from './use-remote-text'

/** `waits`: Ein Auftrag läuft, Anhänge gehen erst danach. `refused`: Warum nichts dazukam. */
export function useImageNote(
  images: () => ImageInput | undefined,
  waits: () => boolean,
  refused: () => Refusal | undefined
) {
  const t = useRemoteText()
  /** Was die Nachricht aufhält oder schiefging; es steht deutlicher da als ein Stand. */
  const problem = computed(() => {
    const words = t.value.images.problem
    const { problem: found, list, allowed } = images() ?? {}
    const refusal = refused()
    if (refusal) return words[refusal]
    if (found) return words[found]
    return list?.length && allowed === false ? words.model : undefined
  })
  const note = computed(() => {
    const { reading, count, full } = images() ?? {}
    if (reading) return undefined
    if (problem.value) return problem.value
    if (waits() && count) return t.value.images.waits
    return full ? t.value.images.full : undefined
  })
  const spoken = computed(() => {
    const { reading, count = 0 } = images() ?? {}
    if (reading) return t.value.images.reading
    return note.value ?? (count ? t.value.images.count(count) : '')
  })
  return { problem, note, spoken }
}
