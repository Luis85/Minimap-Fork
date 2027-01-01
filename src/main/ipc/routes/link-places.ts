/** Die Ablagen der Verknüpfungen eines Chats (remote-control/238), zusammengesetzt aus Board, Epics, Pull Requests, Git und Arbeitsständen. */
import type { AbsolutePath } from '../../../shared/brands'
import type { ImplOf } from '../../../shared/capabilities'
import { onlyMarked, sameLink, type LinkKind } from '../../../shared/sessions/chat-links'
import type { LinkFailure, LinkPlaces, LinkTarget } from '../../ports/chat-links'
import { agentView } from '../../ports/data-folder'
import {
  boardSource,
  boardTargets,
  boardWriteOf,
  linkOnBoard,
  unlinkOnBoard,
  workflowConfigOf,
  type Board,
  type BoardFeaturesParts
} from '../../workflow'
import { contextPlaces, type ContextPlaceParts } from './link-places-contexts'
import { onlyInWorktree } from './link-places-elsewhere'
import { gitPlaces, type BranchPull, type GitPlaceParts } from './link-places-git'

export type PlaceParts = Pick<BoardFeaturesParts, 'boardConfig' | 'files' | 'pathPlatform' | 'costProfile'> & {
  board: Pick<Board, 'state' | 'read' | 'inFiles'>
} & GitPlaceParts &
  ContextPlaceParts
type PullLinks = Pick<ImplOf<'pull-request-sessions', 'main'>, 'known' | 'link' | 'unlink'>

const unless = (saved: boolean): LinkFailure | undefined => (saved ? undefined : 'unavailable')

/** Agent und Handy sehen den Datenordner der App nicht: Ein Ziel darin gibt es für sie nicht (agenten-zugriff/65). */
export function linkPlaces(all: PlaceParts, pulls: () => PullLinks | undefined): LinkPlaces {
  const parts = { ...all, files: agentView(all.files) }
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
  async function changePull(
    root: AbsolutePath,
    id: string,
    change: (offer: PullLinks, id: string) => Promise<{ value: true } | { reason: string }>
  ): Promise<LinkFailure | undefined> {
    const offer = pulls()
    const pull = (await knownPulls(root))?.find(
      (one) => (one.number === undefined ? one.id : String(one.number)) === id
    )
    if (!offer || !pull) return 'unavailable'
    const changed = await change(offer, pull.id)
    if ('value' in changed) return undefined
    return changed.reason === 'busy' || changed.reason === 'conflict' ? changed.reason : 'unavailable'
  }
  /** Das Board zum Schreiben, gelesen wie es in den Dateien steht. */
  async function boardOf(root: AbsolutePath) {
    const write = await boardWriteOf(parts, root)
    return [write, await parts.board.inFiles(root, write.config.root, parts.files)] as const
  }
  const boardSessions = (root: AbsolutePath) => parts.board.state.sessions?.of(root) ?? []
  return {
    async targets(root, chat, human, options) {
      const config = await workflowConfigOf(parts, root)
      const pulled = await knownPulls(root)
      const [board, local, states] = await Promise.all([
        parts.board.inFiles(root, config.root, parts.files, options),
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
          ...boardTargets(root, board, boardSessions(root)),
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
      if (target.kind !== 'epic')
        return boardSource(
          write,
          await parts.board.read(root, write.config.root, parts.files, { follows: true }),
          target
        )
      const epic = write.config.epics.find(({ id }) => id === target.id)
      return epic && { title: epic.title, text: epic.description }
    },
    async ticketSessions(root, id) {
      const config = await workflowConfigOf(parts, root)
      const targets = boardTargets(
        root,
        await parts.board.inFiles(root, config.root, parts.files, { follows: true }),
        boardSessions(root)
      )
      return targets.find((one) => sameLink(one, { kind: 'ticket', id }))?.sessions ?? []
    },
    async onlyInWorktree(root, target) {
      const { root: tickets } = await workflowConfigOf(parts, root)
      return onlyInWorktree(parts, await git.folders(root), tickets, target)
    },
    async link(root, target, chat) {
      if (onlyMarked(target.kind)) return undefined
      if (target.kind === 'work-context') return unless(await contexts.link(root, target.id, chat))
      const session = chat.sessionId
      if (target.kind === 'epic') return unless(epics.link(root, target.id, session).kind === 'saved')
      if (target.kind === 'pull-request')
        return changePull(root, target.id, (offer, id) => offer.link({ root, id, session }))
      return unless(linkOnBoard(...(await boardOf(root)), target, session))
    },
    async unlink(root, target, sessions) {
      if (onlyMarked(target.kind)) return undefined
      if (target.kind === 'work-context') return unless(await contexts.unlink(root, target.id, sessions))
      if (target.kind === 'epic') return unless(epics.unlink(root, target.id, sessions).kind === 'saved')
      if (target.kind === 'pull-request')
        return changePull(root, target.id, (offer, id) => offer.unlink({ root, id, sessions: [...sessions] }))
      return unless(await unlinkOnBoard(...(await boardOf(root)), target, sessions))
    }
  }
}
