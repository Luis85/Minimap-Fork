/**
 * Die Angaben zu einem Chat, solange ihr Blatt offen ist (remote-control/221): erst, was der Rechner schon weiß, dann mit
 * neu gelesenem Kontingent. Endet ein Auftrag oder geht sein Projekt am Rechner auf oder zu, liest es noch einmal; ebenso
 * bald, wenn das Lesen scheiterte oder der Rechner das Projekt für zu hielt, das Handy aber nicht.
 */
import { onScopeDispose, ref, shallowRef, watch } from 'vue'
import type { RemoteAbout } from '../../../../shared/remote/about'
import { readAbout } from '../api/about'
import { useConnection } from './use-connection'

const AGAIN_MS = 2_500

/** `state`: woran zu erkennen ist, dass sich die Angaben geändert haben können; `closed`: Das Handy hält das Projekt für zu. */
export function useAbout(id: string, state: () => string, closed: () => boolean) {
  const { send } = useConnection()
  const about = shallowRef<RemoteAbout>()
  const loading = ref(false)
  /** Der letzte Versuch brachte nichts; Gelesenes bleibt stehen. */
  const failed = ref(false)
  const left = new AbortController()
  /** Während gelesen wurde, änderte sich der Stand. */
  let again = false
  let next: ReturnType<typeof setTimeout> | undefined

  async function load(): Promise<void> {
    again = loading.value
    if (again) return
    clearTimeout(next)
    loading.value = true
    for (const atOnce of [true, false]) {
      const read = await readAbout(send, id, atOnce, left.signal)
      if (left.signal.aborted) return
      failed.value = 'reason' in read
      if (!('reason' in read)) about.value = read
    }
    loading.value = false
    if (again) return void load()
    // Startet der Rechner gerade neu, bekommt das Handy das „zu“ womöglich nie mit und sähe sonst nicht noch einmal nach.
    if (failed.value || (about.value?.closed && !closed())) next = setTimeout(() => void load(), AGAIN_MS)
  }
  /** Nach einer Änderung am Chat; auf das Kontingent wartet es nicht. */
  async function refresh(): Promise<void> {
    const read = await readAbout(send, id, true, left.signal)
    if (!left.signal.aborted && !('reason' in read)) about.value = read
  }
  void load()
  watch(state, () => void load())
  onScopeDispose(() => {
    left.abort()
    clearTimeout(next)
  })
  return { about, loading, failed, refresh }
}
