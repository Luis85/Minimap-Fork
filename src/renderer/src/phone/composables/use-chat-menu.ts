/** Das Menü eines Chats (remote-control/260): ob er eines hat, und der Weg ins Archiv; seine Zweige gehen mit. */
import { computed, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { MenuStep } from '../route'
import { withBranches } from '../sessions/tree'
import { useConnection } from './use-connection'

export function useChatMenu(
  props: Readonly<{ session: RemoteRow; rows?: readonly RemoteRow[] | undefined }>,
  /** Der offene Schritt; ohne ist es zu. */
  step: Ref<MenuStep | undefined>,
  {
    archive,
    archived,
    leads
  }: {
    archive: () => Promise<boolean>
    /** Er ist im Archiv; sonst steht der Grund in der Ansicht. */
    archived: () => void
    /** Es führt anderswohin: zum Pull Request oder in die Mindmap. */
    leads: () => boolean
  }
) {
  const { device } = useConnection()
  /** So viele Zweige gehen mit; fehlt, wo er sich von hier nicht archivieren lässt. */
  const archives = computed(() => {
    if (!device.value.control || props.session.projectId === undefined) return undefined
    return withBranches(props.rows ?? [], props.session.id).length - 1
  })
  /** Steht es offen? Fehlt, wo sich mit dem Chat nichts tun lässt. */
  const menuShown = computed(() => {
    const changes = props.session.kind === 'native' && device.value.control
    return changes || archives.value !== undefined || leads() ? !!step.value : undefined
  })
  async function archiveChat(): Promise<void> {
    if (await archive()) archived()
    else step.value = undefined
  }
  return { archives, archiveChat, menuShown }
}
