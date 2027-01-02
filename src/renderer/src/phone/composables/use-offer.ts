/** Projekte und Angebot des Rechners für ein Eingabefeld für eine neue Session; lädt, sobald das Gerät das Recht dazu hat. */
import { computed, ref, shallowRef, watch } from 'vue'
import type { RemoteOffer, RemoteProject } from '../../../../shared/remote'
import { listProjects, readOffer } from '../api/starts'
import { useConnection } from './use-connection'
import { useOpenProjects } from './use-projects'
import { useRemoteText } from './use-remote-text'

interface Wanted {
  /** Nur dieses Projekt. */
  fixed?: string | undefined
  /** Der Name des gewählten Projekts. */
  named?: string | undefined
  /** Die Kennung des in diesem Formular schon früher gewählten; ist es zu, gilt `named`. */
  before?: string | undefined
  /** Ist es nicht offen, tut es jedes andere: Es beginnt nichts darin. */
  any?: boolean | undefined
}

/** Das feste Projekt, sonst das hier gewählte, sonst das mit diesem Namen, sonst das einzige; nie ungefragt ein anderes. */
function projectIn(listed: RemoteProject[], chosen: string, { fixed, named, any }: Wanted): string {
  if (fixed) return listed.find(({ id }) => id === fixed)?.id ?? ''
  const found = listed.find(({ id }) => id === chosen) ?? listed.find(({ name }) => name === named)
  const other = any || (!named && listed.length === 1) ? listed[0] : undefined
  return (found ?? other)?.id ?? ''
}

export function useOffer({ fixed, named, before, any }: Wanted) {
  const { send, device, cut } = useConnection()
  /** `undefined`, bis der Rechner geantwortet hat. */
  const projects = shallowRef<RemoteProject[]>()
  const project = ref(before ?? '')
  const offer = shallowRef<RemoteOffer>()
  const failed = ref(false)
  /** Das feste oder gewählte Projekt ist nicht mehr geöffnet. */
  const closed = computed(() => !!(fixed || named) && !!projects.value && !project.value)
  /** Mehrere sind offen, und keines ist gewählt. */
  const unchosen = computed(() => !fixed && !project.value && !!projects.value?.length)
  const allowed = computed(() => device.value.start)
  const t = useRemoteText()
  /** Warum gerade nichts zur Wahl steht. */
  const hint = computed(() => {
    if (failed.value) return t.value.unread
    if (projects.value?.length === 0 && !fixed) return t.value.noProject
    if (closed.value) return t.value.closedProject
    if (unchosen.value) return t.value.projects.pickOne
    if (!offer.value) return t.value.loading
    return offer.value.providers.length ? undefined : t.value.noProvider
  })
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
    project.value = projectIn(listed, project.value, { fixed, named, any })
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
  // Der Rechner antwortet wieder: Was beim Abriss fehlte, kommt von selbst nach.
  watch(cut, (now) => {
    if (!now && failed.value) void load()
  })
  // Am Rechner ging ein Projekt auf, solange hier keines zur Wahl stand.
  const opened = useOpenProjects()?.open
  watch(
    () => opened?.value,
    (now) => {
      if (now && allowed.value && projects.value && !project.value) void load()
    }
  )
  /** Ein anderes Projekt: Anbieter und Ordner gelten je Projekt. */
  function choose(id: string): void {
    project.value = id
    void load()
  }
  return { allowed, projects, project, closed, unchosen, offer, failed, hint, load, choose }
}
