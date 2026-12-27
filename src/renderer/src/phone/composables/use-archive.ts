/** Der Weg eines Chats ins Archiv; seine Zweige gehen mit. */
import { computed } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import { withBranches } from '../sessions/tree'
import { useConnection } from './use-connection'

export function useArchive(
  props: Readonly<{ session: RemoteRow; rows?: readonly RemoteRow[] | undefined }>,
  archive: () => Promise<boolean>,
  /** `gone`: Er ist im Archiv; sonst steht der Grund in der Ansicht. */
  done: (gone: boolean) => void
) {
  const { device } = useConnection()
  /** So viele Zweige gehen mit; fehlt, wo er sich von hier nicht archivieren lässt. */
  const archives = computed(() => {
    if (!device.value.control || props.session.projectId === undefined) return undefined
    return withBranches(props.rows ?? [], props.session.id).length - 1
  })
  async function archiveChat(): Promise<void> {
    done(await archive())
  }
  return { archives, archiveChat }
}
