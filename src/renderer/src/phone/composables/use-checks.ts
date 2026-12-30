/** Die Checks der offenen Projekte und Bitten um Zugriff, solange jemand sie ansieht (checks/14). Der Strom meldet sie nicht. */
import { computed, ref, shallowRef, watch } from 'vue'
import type { RemoteAccess, RemoteCheckProject } from '../../../../shared/remote/checks'
import { listAccess, listChecks } from '../api/checks'
import type { CheckPlace } from '../route'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'

const EVERY_MS = 20_000
/** Solange einer läuft. */
const RUNNING_MS = 3000

export function useChecks(wanted: () => boolean) {
  const { send, paired, device } = useConnection()
  /** `undefined`, bis die erste Antwort da ist. */
  const projects = shallowRef<RemoteCheckProject[]>()
  const access = shallowRef<readonly RemoteAccess[]>([])
  /** Der letzte Versuch schlug fehl; Gelesenes bleibt stehen. */
  const failed = ref(false)
  const active = (): boolean => paired.value && wanted()
  const running = computed(() =>
    projects.value?.some(({ overview }) => overview?.checks.some(({ runs }) => runs[0]?.state === 'running'))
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
  const refresh = useRepeat(
    active,
    () => (running.value ? RUNNING_MS : EVERY_MS),
    async () => {
      await Promise.all([readChecks(), readAccess()])
    }
  )
  watch(
    () => device.value.control,
    (allowed) => {
      if (allowed) void refresh()
      else access.value = []
    }
  )
  const find = ({ project, name }: CheckPlace) =>
    projects.value?.find(({ id }) => id === project)?.overview?.checks.find((check) => check.name === name)
  function reset(): void {
    projects.value = undefined
    access.value = []
  }
  return { projects, access, failed, refresh, find, reset }
}
