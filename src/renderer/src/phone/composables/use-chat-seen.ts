/** Meldet dem Rechner, bis wohin ein Chat am Handy zu sehen war (remote-control/294); damit gilt er überall als gelesen. */
import type { Ref } from 'vue'
import { remotePaths, type RemoteRow, type RemoteStatus, type RemoteView } from '../../../../shared/remote'
import type { RemoteSeen } from '../../../../shared/remote/seen'
import { useEndSeen } from '../../composables/use-end-seen'
import { useConnection } from './use-connection'

interface Shown {
  view: Readonly<Ref<RemoteView | undefined>>
  /** Der Stand kam in dieser Ansicht vom Rechner, nicht nur aus dem Gemerkten. */
  fresh: Readonly<Ref<boolean>>
  status: Readonly<Ref<RemoteStatus>>
  atEnd: Readonly<Ref<boolean>>
  /** Was über dem Verlauf liegen kann, offen sobald es einen Wert hat. */
  over: readonly Readonly<Ref<unknown>>[]
}

export function useChatSeen(
  props: Readonly<{ session: RemoteRow; covered?: boolean }>,
  { view, fresh, status, atEnd, over }: Shown
): void {
  const { online, device, tell } = useConnection()
  // Von Sessions im Terminal weiß Minimap es nicht, und der Server ohne Fenster führt es nicht.
  const kept = (): boolean => props.session.kind === 'native' && !device.value.served
  useEndSeen(
    {
      sequence: () => (fresh.value && online.value && kept() ? view.value?.sequence : undefined),
      atEnd: () => atEnd.value && !props.covered && over.every(({ value }) => !value),
      writes: () => status.value === 'running'
    },
    (sequence) => tell(remotePaths.seen, { session: props.session.id, sequence } satisfies RemoteSeen)
  )
}
