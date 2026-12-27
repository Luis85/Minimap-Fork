/**
 * Ein nativer Chat eines offenen Projekts vom Handy: was es davon sieht, und was der Rechner von ihm annimmt. Eine
 * Antwort auf etwas Gezeigtes ist an den Stand gebunden, den das Handy zeigte. Eine Nachricht nicht (remote-control/262):
 * Begann oder endete inzwischen ein Lauf, geht sie sofort ab oder wartet.
 */
import type { RemoteReceipt, RemoteSessionAction, RemoteView } from '../../shared/remote'
import { attachmentsOf, type RemoteAttached } from '../../shared/remote/images'
import { contextOf, endingOf, messageVersion, runningState } from '../../shared/remote/native-state'
import type { NativeReason } from '../../shared/sessions/native-reason'
import { allowsAll } from '../../shared/sessions/native-grants'
import { chatName } from '../../shared/sessions/native-name'
import { nativeStatus } from '../../shared/sessions/native-session'
import { archiveTree, startNative, type NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { remoteArrivals } from './arrivals'
import { treePage } from './branches'
import type { ChatLinks } from './chat-links'
import { ideaDraft } from './idea-draft'
import type { GoesOn } from './resting'
import { optionsFor } from './run-options'
import { startWaiting } from './waiting-start'
import type { Mentions } from './mentions'
import type { WaitingMessages } from './waiting-messages'
import type { Wakes } from './wakes'
import type { IdeaPublisher } from './idea-publisher'
import type { ReadsImages } from './image-models'
import type { NativeItem, RemoteSources } from './sources'

/** Wie lange der laufende Auftrag schon dauert; nach einem Neustart der App ist sein Beginn unbekannt. */
function runningFor({ snapshot, entry }: NativeItem): number | undefined {
  const turn = snapshot.phase === 'active' ? entry.conversation.history.at(-1) : undefined
  const started = turn?.events.find(({ kind }) => kind === 'started')
  const at = started && turn?.observed?.[started.sequence]
  return at === undefined ? undefined : Math.max(0, Date.now() - at)
}

/** Ob Minimap im laufenden oder letzten Auftrag ablehnte, weil niemand antworten konnte; der nächste löscht den Hinweis. */
function unanswered({ snapshot, entry }: NativeItem): boolean {
  const run = snapshot.phase === 'active' ? snapshot.runId : snapshot.lastRun?.runId
  return !!run && entry.unanswered === run
}

/** Warum der Chat etwas nicht annahm, in den Gründen des Handys. */
function receipt(result: { value: unknown } | { reason: NativeReason }): RemoteReceipt {
  if ('value' in result) return { value: true }
  const { reason } = result
  if (reason === 'busy' || reason === 'folder-busy') return { reason: 'busy' }
  return { reason: reason === 'wrong-run' || reason === 'wrong-request' ? 'changed' : 'failed' }
}

/** Der Lauf begann oder endete genau in diesem Moment: Es ging nichts hinaus. */
const missed = (result: { value: unknown } | { reason: NativeReason }): boolean =>
  'reason' in result && (result.reason === 'busy' || result.reason === 'wrong-run')

export function nativeAccess(
  sessions: NativeSessions,
  item: NativeItem,
  current: () => boolean,
  {
    promptText,
    files,
    publisher,
    readsImages,
    arrivals,
    waiting,
    wakes,
    links,
    mentions,
    goesOn,
    held,
    authorized
  }: Pick<RemoteSources, 'promptText' | 'files'> & {
    publisher: IdeaPublisher
    readsImages: ReadsImages
    arrivals: ReturnType<typeof remoteArrivals>
    waiting: WaitingMessages
    wakes: Wakes
    links: Pick<ChatLinks, 'disconnect'>
    mentions: Pick<Mentions, 'resolve'>
    goesOn: GoesOn
    /** Der Autopilot arbeitet inzwischen in ihrem Pull Request. */
    held: () => Promise<boolean>
    /** Das Gerät ist noch gekoppelt und die Freigabe an. */
    authorized: () => boolean
  },
  gate?: ContextGate
) {
  /** Beendet, aber nur bis zur nächsten Nachricht: was im Gesprächsbaum steht oder eine Idee ist (`goesOn`). */
  const resting = () => item.snapshot.phase === 'ended' && goesOn(item)
  const status = () => (resting() ? 'free' : nativeStatus(item.snapshot))
  /** Ein Auftrag läuft, und niemand hat schon sein Ende verlangt. */
  const working = () => status() === 'running' && item.snapshot.phase === 'active' && !item.snapshot.control
  const steers = () => !!sessions.providerFor(item.snapshot.providerId)?.steer
  /** Was man am Chat tun kann, richtet sich nach dem Lauf, nicht nach dem gezeigten Status. */
  const writable = () => status() === 'free' || (working() && steers())
  /** Der Anbieter nimmt im Lauf nichts an: Die Nachricht wartet hier auf sein Ende. */
  const queues = () => working() && !steers()
  /**
   * Ob dem Handy der laufende Auftrag schon bekannt war, als die Nachricht entstand. In einen, der erst danach begann,
   * gehört sie nicht: Sie wartet auf sein Ende.
   */
  const knew = (sequence: number): boolean => {
    const events = item.snapshot.phase === 'active' ? item.entry.conversation.history.at(-1)?.events : undefined
    const started = events?.find(({ kind }) => kind === 'started')
    return !!started && sequence >= started.sequence
  }
  function rename(wanted: string): RemoteReceipt {
    const name = chatName(wanted)
    if (!name) return { reason: 'no-name' }
    return receipt(sessions.overview.rename(item.entry.environment, item.snapshot.sessionId, name))
  }
  return {
    async read(): Promise<RemoteView | undefined> {
      const { idea, cwd } = item.entry
      const draft = idea && (await ideaDraft(files, cwd, idea))
      const before = messageVersion(item)
      const options = await optionsFor(item, sessions)
      const provider = sessions.providerFor(item.snapshot.providerId)
      const images = options && (await readsImages(provider, options.model, item.snapshot.sessionId))
      if (!current()) return
      const ending = endingOf(item.snapshot)
      const runMs = runningFor(item)
      return {
        sequence: before,
        ...runningState(item.snapshot),
        ...(draft && { draft, publication: publisher.stateOf(item) }),
        status: waiting.statusOf(item, status()),
        history: arrivals.on(item, treePage(sessions, item, promptText)),
        ...(ending && { ending }),
        ...(unanswered(item) && { unanswered: true as const }),
        ...(runMs !== undefined && { runMs }),
        ...contextOf(item.snapshot),
        ...(options?.profile === 'approval' && options.shell && { allowsAll: allowsAll(item.grants()) }),
        ...(images !== undefined && { images }),
        ...(resting() && { restarts: true as const }),
        ...(options && queues() && { queues: true as const }),
        ...waiting.viewOf(item),
        ...wakes.viewOf(item),
        writable: !!options && writable() && before === messageVersion(item)
      }
    },
    async act(input: RemoteSessionAction, sender?: string): Promise<RemoteReceipt> {
      const state = item.snapshot
      if (input.decision === 'key' || input.decision === 'type') return { reason: 'unsuited' }
      if (!current()) return { reason: 'gone' }
      // Eine Einstellung des Chats, keine Antwort: Sie hängt nicht am gezeigten Stand.
      if (input.decision === 'archive') return receipt(await archiveTree(sessions, item))
      if (input.decision === 'rename') return rename(input.name)
      if (input.decision === 'withdraw') return waiting.withdraw(item, input.message, sender)
      if (input.decision === 'go-on') return waiting.goOn(item, sender)
      if (input.decision === 'wake') return wakes.set(item, input)
      if (input.decision === 'daily') return wakes.setDaily(item, input)
      if (input.decision === 'events') return wakes.manage(item, input)
      if (input.decision === 'unlink')
        return (await links.disconnect(item, input.link)) ? { value: true } : { reason: 'failed' }
      if (input.decision === 'allow-all') return receipt(item.allowAll(input.on))
      if (state.phase !== 'active' || state.runId !== input.runId) return { reason: 'changed' }
      // Der Lauf genügt als Bindung: Was er inzwischen schrieb, ändert nichts daran, dass er anhalten soll.
      if (input.decision === 'interrupt')
        return receipt(await item.interrupt({ sessionId: state.sessionId, runId: state.runId }))
      if (messageVersion(item) !== input.sequence) return { reason: 'changed' }
      const request = state.pending.find(
        (value) => value.requestId === input.requestId && value.actionId === input.actionId
      )
      if (!request) return { reason: 'changed' }
      const { subject, actionId, requestId } = request
      const target = { sessionId: state.sessionId, runId: state.runId, subject, actionId, requestId }
      const answer = await item.answer(
        input.decision === 'reply'
          ? { ...target, decision: input.decision, text: input.text }
          : { ...target, decision: input.decision },
        current
      )
      return receipt(answer)
    },
    async send(
      prompt: string,
      sequence: number,
      mayStart = () => true,
      attached?: RemoteAttached,
      /** Die Kennung des Auftrags; so steht er auch im Verlauf. */
      request: string = crypto.randomUUID(),
      sender?: string
    ): Promise<RemoteReceipt> {
      if (!current()) return { reason: 'gone' }
      // Noch einmal geschickt, etwa nach einem Neustart: Er ist schon da.
      if (arrivals.has(item, request) || waiting.took(item, request)) return { value: true }
      const mentioned = await mentions.resolve(item.entry.environment, attached?.mentions)
      if ('reason' in mentioned) return mentioned
      const { items, named } = mentioned.value
      if (!current()) return { reason: 'gone' }
      // Inzwischen noch einmal geschickt.
      if (arrivals.has(item, request) || waiting.took(item, request)) return { value: true }
      /**
       * Stellt sie an: Ist der Chat frei, beginnt sie sofort, sonst nach dem Lauf. Eine offene Rückfrage beantwortet sie
       * damit nie.
       */
      const enqueue = async (): Promise<RemoteReceipt> => {
        const over = item.snapshot.phase === 'ended' && !resting()
        if (over || (resting() && !mayStart()) || !(await optionsFor(item, sessions))) return { reason: 'unsuited' }
        if (!current()) return { reason: 'gone' }
        const start = startWaiting(item, {
          sessions,
          prompt,
          attached,
          mentions,
          current,
          held,
          authorized,
          mayStart,
          gate,
          promptText
        })
        return waiting.add(item, { request, text: prompt, attached, named, start, sender })
      }
      const state = item.snapshot
      const moved = messageVersion(item) !== sequence
      // Wartet schon etwas, kommt sie dahinter (remote-control/244), auch wenn der Chat gerade fertig wird oder frei ist.
      if (waiting.has(item) || queues() || (moved && !(working() && knew(sequence)))) return enqueue()
      // In einen laufenden Auftrag lässt sich nur Text nachreichen.
      if (!writable() || (resting() && !mayStart()) || (attached && state.phase === 'active'))
        return { reason: 'unsuited' }
      const options = await optionsFor(item, sessions)
      if (!options) return { reason: 'unsuited' }
      if (!current()) return { reason: 'gone' }
      if (state.phase === 'active') {
        const steered = await arrivals.steer(item, request, () =>
          item.steer({ sessionId: state.sessionId, runId: state.runId, text: prompt })
        )
        return missed(steered) ? enqueue() : receipt(steered)
      }
      const valid = () => current() && messageVersion(item) === sequence && writable()
      if (!valid()) return enqueue()
      const start = async (expectedSequence: number, still: () => boolean): Promise<RemoteReceipt> => {
        const started = await startNative(
          item,
          {
            sessionId: state.sessionId,
            commandId: request,
            expectedSequence,
            options,
            prompt,
            ...attachmentsOf(attached ?? {}, items)
          },
          { gate, current: still, permission: still, promptText }
        )
        // Vor der Übergabe abgelehnt: ein Anhang, das der Anbieter oder das Modell nicht nimmt.
        if (missed(started)) return enqueue()
        const refused = 'reason' in started && (started.reason === 'unsupported' || started.reason === 'invalid')
        return attached && refused ? { reason: 'unsuited' } : receipt(started)
      }
      if (!resting()) return start(sequence, valid)
      const resumed = await item.resume()
      if ('reason' in resumed) return receipt(resumed)
      const version = messageVersion(item)
      return start(version, () => current() && mayStart() && messageVersion(item) === version && writable())
    }
  }
}
