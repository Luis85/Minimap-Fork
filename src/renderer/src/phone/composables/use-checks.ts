/** Die Checks der offenen Projekte und Bitten um Zugriff, solange jemand sie ansieht (checks/14). Der Strom meldet sie nicht. */
import { computed, ref, shallowRef, watch } from 'vue'
import type { RemoteAccess, RemoteCheck, RemoteCheckProject } from '../../../../shared/remote/checks'
import { listAccess, listChecks, listPullChecks } from '../api/checks'
import type { CheckPlace, Route } from '../route'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'

const EVERY_MS = 20_000
/** Solange einer läuft. */
const RUNNING_MS = 3000
const isRunning = ({ runs }: RemoteCheck): boolean => runs[0]?.state === 'running'

/** `route`: ob die Liste zu sehen ist und welcher Check offen ist, vielleicht einer eines Pull Requests (checks/23). */
export function useChecks(route: () => Pick<Route, 'checks' | 'check'>) {
  const wanted = (): boolean => !!route().checks
  /** Ein Dokument liest sich selbst (`OpenDocument.vue`). */
  const opened = (): CheckPlace | undefined => {
    const { check } = route()
    return check?.commit === undefined ? check : undefined
  }
  const { send, paired, device } = useConnection()
  /** `undefined`, bis die erste Antwort da ist. */
  const projects = shallowRef<RemoteCheckProject[]>()
  const access = shallowRef<readonly RemoteAccess[]>([])
  /** Der letzte Versuch schlug fehl; Gelesenes bleibt stehen. */
  const failed = ref(false)
  /** Die eigenen Checks des Pull Requests, zu dem der offene gehört. */
  const ofPull = shallowRef<{ pull: string; checks: readonly RemoteCheck[] }>()
  const pullOpened = () => opened()?.pull
  const active = (): boolean => paired.value && (wanted() || pullOpened() !== undefined)
  const running = computed(() =>
    pullOpened() === undefined
      ? projects.value?.some(({ overview }) => overview?.checks.some(isRunning))
      : ofPull.value?.checks.some(isRunning)
  )
  async function readAccess(): Promise<void> {
    if (!device.value.control) return
    const asked = await listAccess(send)
    if (active() && device.value.control && !('reason' in asked)) access.value = asked
  }
  async function readChecks(): Promise<void> {
    const read = await listChecks(send)
    if (!active()) return
    failed.value = 'reason' in read
    if (!('reason' in read)) projects.value = read
  }
  async function readOfPull({ project, pull }: CheckPlace): Promise<void> {
    if (pull === undefined) return
    const asked = await listPullChecks(send, project, pull)
    if (!active() || pullOpened() !== pull) return
    // `gone`: Sein Branch liegt nicht mehr auf dem Rechner; dann gibt es auch den Check hier nicht mehr.
    const checks = 'overview' in asked ? asked.overview.checks : asked.reason === 'gone' ? [] : undefined
    failed.value = !checks
    if (checks) ofPull.value = { pull, checks }
  }
  const refresh = useRepeat(
    active,
    () => (running.value ? RUNNING_MS : EVERY_MS),
    async () => {
      const place = opened()
      await (place?.pull === undefined ? Promise.all([readChecks(), readAccess()]) : readOfPull(place))
    }
  )
  watch(
    () => device.value.control,
    (allowed) => {
      if (allowed) void refresh()
      else access.value = []
    }
  )
  /** `undefined`, bis die Checks gelesen sind, zu denen er gehört. */
  function listed({ project, pull }: CheckPlace): readonly RemoteCheck[] | undefined {
    if (pull !== undefined) return ofPull.value?.pull === pull ? ofPull.value.checks : undefined
    return projects.value && (projects.value.find(({ id }) => id === project)?.overview?.checks ?? [])
  }
  const find = (place: CheckPlace) => listed(place)?.find(({ name }) => name === place.name)
  function reset(): void {
    projects.value = undefined
    access.value = []
    ofPull.value = undefined
  }
  return { projects, access, failed, refresh, listed, find, reset }
}
