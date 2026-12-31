/** Die Ablagen der Verknüpfungen eines Chats (remote-control/238), zusammengesetzt aus Board, Epics, Pull Requests, Git und Arbeitsständen. */
import type { AbsolutePath } from '../../../shared/brands'
import type { ImplOf } from '../../../shared/capabilities'
import { onBoard, onlyMarked, sameLink, type LinkKind, type LinkRef } from '../../../shared/sessions/chat-links'
import type { LinkFailure, LinkOutcomes, LinkPlaces, LinkTarget } from '../../ports/chat-links'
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

type PlaceChanges<T> = Record<
  'board' | 'pull-request' | 'epic' | 'work-context',
  (own: readonly T[]) => Promise<LinkOutcomes>
>

const unless = (saved: boolean): LinkFailure | undefined => (saved ? undefined : 'unavailable')

async function inTurn<T>(all: readonly T[], change: (one: T) => Promise<boolean>): Promise<LinkOutcomes> {
  const outcomes: (LinkFailure | undefined)[] = []
  for (const one of all) outcomes.push(unless(await change(one)))
  return outcomes
}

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
  /** Ändert die Pull Requests nacheinander; welche es gibt, liest es einmal. */
  async function changePulls(
    root: AbsolutePath,
    targets: readonly LinkRef[],
    change: (offer: PullLinks, id: string) => Promise<{ value: true } | { reason: string }>
  ): Promise<LinkOutcomes> {
    const offer = pulls()
    const known = (await knownPulls(root)) ?? []
    const outcomes: (LinkFailure | undefined)[] = []
    for (const target of targets) {
      const pull = known.find((one) => pullTarget(one).id === target.id)
      const changed = offer && pull ? await change(offer, pull.id) : { reason: 'unavailable' }
      if ('value' in changed) outcomes.push(undefined)
      else outcomes.push(changed.reason === 'busy' || changed.reason === 'conflict' ? changed.reason : 'unavailable')
    }
    return outcomes
  }
  /** Teilt die Ziele nach ihrer Ablage auf; jede bekommt ihre in einem Zug, und jedes Ziel behält seinen Platz. */
  async function eachPlace<T extends LinkRef>(targets: readonly T[], by: PlaceChanges<T>): Promise<LinkOutcomes> {
    const outcomes = new Map<T, LinkFailure | undefined>()
    for (const place of ['board', 'pull-request', 'epic', 'work-context'] as const) {
      const own = targets.filter(({ kind }) => (onBoard(kind) ? 'board' : kind) === place)
      if (!own.length) continue
      const done = await by[place](own)
      own.forEach((target, at) => outcomes.set(target, done[at]))
    }
    return targets.map((target) => outcomes.get(target))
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
    async onlyInWorktree(root, targets) {
      const { root: tickets } = await workflowConfigOf(parts, root)
      return onlyInWorktree(parts, await git.folders(root), tickets, targets)
    },
    link: (root, wishes, chat) =>
      eachPlace(wishes, {
        board: async (own) => linkOnBoard(...(await boardOf(root)), own, chat.sessionId).map(unless),
        'pull-request': (own) =>
          changePulls(root, own, (offer, id) => offer.link({ root, id, session: chat.sessionId })),
        epic: async (own) => own.map(({ id }) => unless(epics.link(root, id, chat.sessionId).kind === 'saved')),
        'work-context': (own) => inTurn(own, ({ id }) => contexts.link(root, id, chat))
      }),
    unlink: (root, targets, sessions) =>
      eachPlace(targets, {
        board: async (own) => (await unlinkOnBoard(...(await boardOf(root)), own, sessions)).map(unless),
        'pull-request': (own) =>
          changePulls(root, own, (offer, id) => offer.unlink({ root, id, sessions: [...sessions] })),
        epic: async (own) => own.map(({ id }) => unless(epics.unlink(root, id, sessions).kind === 'saved')),
        'work-context': (own) => inTurn(own, ({ id }) => contexts.unlink(root, id, sessions))
      })
  }
}
