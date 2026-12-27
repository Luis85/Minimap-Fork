/** Die Ablagen der Verknüpfungen eines Chats (remote-control/238), zusammengesetzt aus Board, Epics und Pull Requests. */
import type { AbsolutePath } from '../../../shared/brands'
import type { ImplOf } from '../../../shared/capabilities'
import { processLanguage } from '../../../shared/i18n/current'
import type { LinkKind, LinkRef } from '../../../shared/sessions/chat-links'
import type { LinkPlaces, LinkTarget } from '../../ports/chat-links'
import {
  boardSource,
  boardTargets,
  changeBoardLink,
  workflowConfigOf,
  type BoardWrite,
  type SessionLinkChange
} from '../../workflow'
import type { WorkflowParts } from './workflow'

type PlaceParts = Pick<WorkflowParts, 'board' | 'boardConfig' | 'files' | 'costProfile'>
type PullLinks = Pick<ImplOf<'pull-request-sessions', 'main'>, 'known' | 'link' | 'unlink'>

/** Was ein Schreiber des Boards braucht, einmal je Anfrage gebaut (architecture/98). */
export const boardWriteOf = async (
  parts: Pick<PlaceParts, 'board' | 'boardConfig' | 'files'>,
  environmentPath: AbsolutePath
): Promise<BoardWrite> => ({
  state: parts.board.state,
  files: parts.files,
  environmentPath,
  config: await workflowConfigOf(parts, environmentPath),
  language: processLanguage()
})

export function linkPlaces(parts: PlaceParts, pulls: () => PullLinks | undefined): LinkPlaces {
  const { epics } = parts.costProfile

  async function pullTargets(root: AbsolutePath): Promise<LinkTarget[] | undefined> {
    const known = await pulls()?.known({ root })
    if (!known || 'reason' in known) return undefined
    return known.value.map(({ id, number, title, state, sessions }) => ({
      ...{ kind: 'pull-request' as const, id: number === undefined ? id : String(number), title },
      ...(state !== 'open' && { state }),
      sessions
    }))
  }
  async function change(root: AbsolutePath, target: LinkRef, change: SessionLinkChange): Promise<boolean> {
    if (target.kind === 'epic')
      return (
        ('link' in change ? epics.link(root, target.id, change.link) : epics.unlink(root, target.id, change.unlink))
          .kind === 'saved'
      )
    if (target.kind === 'pull-request') return changePull(root, target.id, change)
    const write = await boardWriteOf(parts, root)
    return changeBoardLink(write, await parts.board.read(root, write.config.root), target, change)
  }
  async function changePull(root: AbsolutePath, id: string, change: SessionLinkChange): Promise<boolean> {
    const offer = pulls()
    const known = await offer?.known({ root })
    if (!offer || !known || 'reason' in known) return false
    const pull = known.value.find((one) => (one.number === undefined ? one.id : String(one.number)) === id)
    if (!pull) return false
    const outcome =
      'link' in change
        ? await offer.link({ root, id: pull.id, session: change.link })
        : await offer.unlink({ root, id: pull.id, sessions: [...change.unlink] })
    return 'value' in outcome
  }
  return {
    async targets(root) {
      const config = await workflowConfigOf(parts, root)
      const [board, pulled] = await Promise.all([parts.board.read(root, config.root), pullTargets(root)])
      const linked = epics.of(root)
      const unread: LinkKind[] = [
        // Ohne den Ordner der Tickets ist nichts darüber bekannt, was dort steht.
        ...(board.problem ? (['ticket', 'feature'] as const) : []),
        ...(pulled ? [] : (['pull-request'] as const))
      ]
      return {
        targets: [
          ...boardTargets(board),
          ...config.epics.map(({ id, title }) => ({ kind: 'epic' as const, id, title, sessions: linked[id] ?? [] })),
          ...(pulled ?? [])
        ],
        unread
      }
    },
    async sourceOf(root, target) {
      const write = await boardWriteOf(parts, root)
      if (target.kind !== 'epic') return boardSource(write, await parts.board.read(root, write.config.root), target)
      const epic = write.config.epics.find(({ id }) => id === target.id)
      return epic && { title: epic.title, text: epic.description }
    },
    link: (root, target, session) => change(root, target, { link: session }),
    unlink: (root, target, sessions) => change(root, target, { unlink: sessions })
  }
}
