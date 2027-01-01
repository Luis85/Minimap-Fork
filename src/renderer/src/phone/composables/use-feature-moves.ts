/** Ein Epic oder Feature umstellen (remote-control/327): ob es geht, der Schritt, seine Meldung und der Weg zurück. */
import type { RemoteEpic, RemoteFeature } from '../../../../shared/remote/pulls'
import { canRise, type RankMove } from '../pulls/feature-order'
import { useConnection } from './use-connection'
import type { MoveNote } from './use-move-note'
import { usePhone } from './use-phone'
import { useRemoteText } from './use-remote-text'

export function useFeatureMoves({ run }: Pick<MoveNote, 'run'>) {
  const { backlog } = usePhone()
  const { device } = useConnection()
  const t = useRemoteText()

  async function rank(move: RankMove): Promise<string | undefined> {
    const refused = await backlog.rank(move)
    const { features, order } = t.value.pulls
    return refused && { ...order.refused, ...features.refused }[refused]
  }
  /** `undone`: was nach „Rückgängig“ noch zurückgeht. */
  async function move(one: RemoteEpic | RemoteFeature, spot: RankMove['spot'], undone?: () => void): Promise<void> {
    const { project, id } = one
    const own = { project, id, kind: 'tickets' in one ? 'feature' : 'epic' } as const
    const back = async (): Promise<void> => {
      undone?.()
      await run({ text: t.value.pulls.order.undone }, () => rank({ ...own, spot: { how: 'back' } }))
    }
    if (await run({ text: t.value.pulls.features.ranked, back }, () => rank({ ...own, spot }))) undone?.()
  }
  /** Dieses Gerät darf ordnen; ohne das Recht ist die Liste nur zu lesen. Ohne Verbindung sperrt es, wer es anbietet. */
  const allowed = (): boolean => device.value.control
  return {
    move,
    allowed,
    rises: (one: RemoteEpic | RemoteFeature): boolean =>
      allowed() && !!backlog.list.value && canRise(backlog.list.value, one)
  }
}
