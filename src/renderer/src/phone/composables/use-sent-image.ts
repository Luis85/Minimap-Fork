/**
 * Ein gesendetes Bild vom Rechner (remote-control/227), sobald `near` gilt. Es lebt nur, solange es zu sehen ist: Nichts davon
 * kommt in einen Speicher des Browsers.
 */
import { onScopeDispose, ref, watch } from 'vue'
import type { Picture } from '../route'
import { readImage } from '../api/images'
import { useConnection } from './use-connection'

export function useSentImage(session: string, { turn, index }: Omit<Picture, 'count'>, near: () => boolean) {
  const { send, online } = useConnection()
  const url = ref<string>()
  /** `gone`: Es gibt das Bild nicht mehr. `failed`: Der Rechner antwortete nicht oder nicht lesbar. */
  const problem = ref<'gone' | 'failed'>()
  const left = new AbortController()
  let reading = false

  async function load(): Promise<void> {
    if (reading || url.value !== undefined) return
    reading = true
    problem.value = undefined
    const read = await readImage(send, session, turn, index, left.signal)
    reading = false
    if (left.signal.aborted) return
    if (!('reason' in read)) url.value = read.url
    else problem.value = read.reason === 'gone' ? 'gone' : 'failed'
  }
  // Nach einem Funkloch noch einmal; ein Bild, das es nicht gibt, kommt nicht wieder.
  watch([near, online], () => near() && online.value && problem.value !== 'gone' && void load(), { immediate: true })
  onScopeDispose(() => left.abort())
  return { url, problem, load }
}
