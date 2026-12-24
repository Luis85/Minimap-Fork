/** Projekte und Angebot des Rechners für das Formular „Neue Session“; lädt, sobald das Gerät das Recht dazu hat. */
import { computed, ref, shallowRef, watch } from 'vue'
import type { RemoteOffer, RemoteProject } from '../../../../shared/remote'
import { listProjects, readOffer } from '../api/starts'
import { useConnection } from './use-connection'

export function useOffer() {
  const { send, device } = useConnection()
  /** `undefined`, bis der Rechner geantwortet hat. */
  const projects = shallowRef<RemoteProject[]>()
  const project = ref('')
  const offer = shallowRef<RemoteOffer>()
  const failed = ref(false)
  const allowed = computed(() => device.value.start)
  let round = 0

  async function load(): Promise<void> {
    const own = ++round
    failed.value = false
    offer.value = undefined
    const listed = await listProjects(send)
    if (own !== round) return
    if ('reason' in listed) {
      failed.value = true
      return
    }
    projects.value = listed
    if (!listed.some(({ id }) => id === project.value)) project.value = listed[0]?.id ?? ''
    if (!project.value) return
    const read = await readOffer(send, project.value)
    if (own !== round) return
    if ('reason' in read) failed.value = true
    else offer.value = read
  }
  watch(
    allowed,
    (on) => {
      if (on) void load()
    },
    { immediate: true }
  )
  /** Ein anderes Projekt: Anbieter und Ordner gelten je Projekt. */
  function choose(id: string): void {
    project.value = id
    void load()
  }
  return { allowed, projects, project, offer, failed, load, choose }
}
