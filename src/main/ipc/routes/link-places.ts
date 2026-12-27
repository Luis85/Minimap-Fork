/** Die Ablagen der Verknüpfungen eines Chats (remote-control/238), zusammengesetzt aus Board, Epics, Pull Requests, Git und Arbeitsständen. */
import type { AbsolutePath } from '../../../shared/brands'
import type { ImplOf } from '../../../shared/capabilities'
import { processLanguage } from '../../../shared/i18n/current'
import { onlyMarked, type LinkKind, type LinkRef } from '../../../shared/sessions/chat-links'
import type { LinkPlaces, LinkTarget } from '../../ports/chat-links'
import {
  boardSource,
  boardTargets,
  changeBoardLink,
  workflowConfigOf,
  type BoardWrite,
  type SessionLinkChange
} from '../../workflow'
import { contextPlaces, type ContextPlaceParts } from './link-places-contexts'
import { gitPlaces, type BranchPull, type GitPlaceParts } from './link-places-git'
import type { WorkflowParts } from './workflow'

export type PlaceParts = Pick<WorkflowParts, 'board' | 'boardConfig' | 'files' | 'costProfile' | 'pathPlatform'> &
  GitPlaceParts &
  ContextPlaceParts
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
  const git = gitPlaces(parts, parts.pathPlatform)
  const contexts = contextPlaces(parts)

  type Pull = BranchPull & { sessions: string[] }
  async function knownPulls(root: AbsolutePath): Promise<Pull[] | undefined> {
    const known = await pulls()?.known({ root })
    return known && 'value' in known ? known.value : undefined
  }
  const pullTarget = ({ id, number, title, state, sessions }: Pull): LinkTarget => ({
    ...{ kind: 'pull-request' as const, id: number === undefined ? id : String(number), title },
    ...(state !== 'open' && { state }),
    sessions
  })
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
    async targets(root, chat, human) {
      const config = await workflowConfigOf(parts, root)
      const pulled = await knownPulls(root)
      const [board, local, states] = await Promise.all([
        parts.board.read(root, config.root),
        git.targets(root, pulled ?? []),
        contexts.targets(root, chat, human)
      ])
      const linked = epics.of(root)
      const unread: LinkKind[] = [
        // Ohne den Ordner der Tickets ist nichts darüber bekannt, was dort steht.
        ...(board.problem ? (['ticket', 'feature'] as const) : []),
        ...(pulled ? [] : (['pull-request'] as const)),
        ...local.unread,
        ...(states ? [] : (['work-context'] as const))
      ]
      return {
        targets: [
          ...boardTargets(board),
          ...config.epics.map(({ id, title }) => ({ kind: 'epic' as const, id, title, sessions: linked[id] ?? [] })),
          ...(pulled ?? []).map(pullTarget),
          ...local.targets,
          ...(states ?? [])
        ],
        unread
      }
    },
    async sourceOf(root, target) {
      if (target.kind === 'work-context') return contexts.sourceOf(root, target.id)
      if (onlyMarked(target.kind)) return git.sourceOf(root, target, (await knownPulls(root)) ?? [])
      const write = await boardWriteOf(parts, root)
      if (target.kind !== 'epic') return boardSource(write, await parts.board.read(root, write.config.root), target)
      const epic = write.config.epics.find(({ id }) => id === target.id)
      return epic && { title: epic.title, text: epic.description }
    },
    async link(root, target, chat) {
      if (onlyMarked(target.kind)) return true
      if (target.kind === 'work-context') return contexts.link(root, target.id, chat)
      return change(root, target, { link: chat.sessionId })
    },
    async unlink(root, target, sessions) {
      if (onlyMarked(target.kind)) return true
      if (target.kind === 'work-context') return contexts.unlink(root, target.id, sessions)
      return change(root, target, { unlink: sessions })
    }
  }
}
