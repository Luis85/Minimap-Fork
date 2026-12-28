/**
 * Ein nativer Chat eines offenen Projekts vom Handy: was es davon sieht, und was der Rechner von ihm annimmt. Eine
 * Antwort auf etwas Gezeigtes ist an den Stand gebunden, den das Handy zeigte. Eine Nachricht nicht (remote-control/262):
 * Begann oder endete inzwischen ein Lauf, geht sie sofort ab oder wartet.
 */
import type { RemoteHeld, RemoteReceipt, RemoteRequest, RemoteSessionAction, RemoteView } from '../../shared/remote'
import { attachmentsOf } from '../../shared/remote/images'
import { contextOf, endingOf, messageVersion, runningState } from '../../shared/remote/native-state'
import type { NativeReason } from '../../shared/sessions/native-reason'
import { allowsAll } from '../../shared/sessions/native-grants'
import { chatName } from '../../shared/sessions/native-name'
import { nativeStatus, openRequests } from '../../shared/sessions/native-session'
import { archiveTree, startNative, type NativeSessions } from '../sessions'
import type { DeviceMessage, DeviceOrder } from '../ports/device-orders'
import type { ContextGate } from '../work-contexts'
import type { remoteArrivals } from './arrivals'
import { treePage } from './branches'
import type { ChatLinks } from './chat-links'
import { ideaDraft } from './idea-draft'
import type { MessageQueue } from './message-queue'
import type { GoesOn } from './resting'
import { optionsFor } from './run-options'
import { requestFiles } from './request-files'
import { startWaiting } from './waiting-start'
import type { Mentions } from './mentions'
import type { Wakes } from './wakes'
import type { IdeaPublisher } from './idea-publisher'
import type { ReadsImages } from './image-models'
import type { NativeItem, RemoteSources } from './sources'

type Pending = Extract<NativeItem['snapshot'], { phase: 'active' }>['pending'][number]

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
  if (reason === 'busy' || reason === 'folder-busy' || reason === 'session-busy') return { reason: 'busy' }
  return { reason: reason === 'wrong-run' || reason === 'wrong-request' ? 'changed' : 'failed' }
}

const notNow: readonly NativeReason[] = ['busy', 'folder-busy', 'session-busy', 'wrong-run']
/** Der Lauf begann oder endete genau in diesem Moment, oder ein anderer schreibt dort: Es ging nichts hinaus. */
const missed = (result: { value: unknown } | { reason: NativeReason }): boolean =>
  'reason' in result && notNow.includes(result.reason)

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
    order,
    served,
    pathsAllowed,
    isCredential
  }: Pick<RemoteSources, 'promptText' | 'files'> & {
    publisher: IdeaPublisher
    readsImages: ReadsImages
    arrivals: ReturnType<typeof remoteArrivals>
    waiting: MessageQueue
    wakes: Wakes
    links: Pick<ChatLinks, 'disconnect'>
    mentions: Pick<Mentions, 'resolve'>
    goesOn: GoesOn
    /** Der Autopilot arbeitet inzwischen in ihrem Pull Request. */
    held: () => Promise<boolean>
    /** Das Gerät, das ihn benutzt, und ob seine Kopplung noch gilt; ohne liest nur der Rechner selbst. */
    order: DeviceOrder | undefined
    /** Am Server gehört eine wartende Nachricht nur ihrem Gerät. */
    served: boolean
    /** Ob Umgebung und Ordner für Geräte noch offen sind (E267, E278). */
    pathsAllowed: () => Promise<boolean>
    /** Enthält die Datei einer Anfrage Zugangsdaten (agenten-zugriff/73)? Ihre Änderung nennte dem Gerät den Inhalt. */
    isCredential: (path: string) => Promise<boolean>
  },
  gate?: ContextGate
) {
  /** Beendet, aber nur bis zur nächsten Nachricht: was im Gesprächsbaum steht oder eine Idee ist (`goesOn`). */
  const resting = () => item.snapshot.phase === 'ended' && goesOn(item)
  const status = () => (resting() ? 'free' : nativeStatus(item.snapshot))
  /** Ein Auftrag läuft, und niemand hat schon sein Ende verlangt. */
  const working = () => status() === 'running' && item.snapshot.phase === 'active' && !item.snapshot.control
  /** Den laufenden Auftrag begann ein Mensch; in den eines Workflows oder Agenten schreibt das Handy nicht. */
  const mine = () => item.writer() === 'interactive'
  const steers = () => !!sessions.providerFor(item.snapshot.providerId)?.steer
  /** Was man am Chat tun kann, richtet sich nach dem Lauf, nicht nach dem gezeigten Status. */
  const writable = () => status() === 'free' || (working() && steers() && mine())
  /** Der Anbieter nimmt im Lauf nichts an: Die Nachricht wartet hier auf sein Ende. */
  const queues = () => working() && !(steers() && mine())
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
  const authorized = () => !order || order.valid()
  const sender = served ? order?.id : undefined
  async function hand(
    prompt: string,
    sequence: number,
    { request, attached, mayStart }: DeviceMessage & { request: string }
  ): Promise<RemoteReceipt> {
    if (!current()) return { reason: 'gone' }
    // Noch einmal geschickt, etwa nach einem Neustart: Er ist schon da.
    if (arrivals.has(item, request) || waiting.took(item, request)) return { value: true }
    const mentioned = await mentions.resolve(item.entry.environment, attached?.mentions)
    if ('reason' in mentioned) return mentioned
    const { items, named } = mentioned.value
    if (!(await pathsAllowed()) || !current()) return { reason: 'gone' }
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
        promptText,
        pathsAllowed
      })
      const expired = order && (() => order.expired())
      return waiting.add(item, { request, text: prompt, attached, named, start, device: order?.id, sender, expired })
    }
    const state = item.snapshot
    const moved = messageVersion(item) !== sequence
    // Wartet schon etwas, kommt sie dahinter (remote-control/244), auch wenn der Chat gerade fertig wird oder frei ist.
    if (waiting.has(item) || queues() || (moved && !(working() && knew(sequence)))) return enqueue()
    // In einen laufenden Auftrag lässt sich nur Text nachreichen.
    if (!writable() || (resting() && !mayStart()) || (attached && state.phase === 'active'))
      return { reason: 'unsuited' }
    const options = await optionsFor(item, sessions)
    if (!options || !item.permits(options)) return { reason: 'unsuited' }
    if (!current()) return { reason: 'gone' }
    if (state.phase === 'active') {
      // Bis sie an der Reihe ist, kann der Zugang weg oder der Lauf vorbei sein.
      const steered = await arrivals.steer(item, request, async () =>
        current()
          ? item.steer({ sessionId: state.sessionId, runId: state.runId, text: prompt })
          : { reason: 'wrong-run' as const }
      )
      // Ein Adapter kann Nachreichen anbieten, obwohl die laufende Version es nicht unterstützt.
      const unknown = 'reason' in steered && steered.reason === 'unsupported'
      return missed(steered) || unknown ? enqueue() : receipt(steered)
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
        {
          ...{ gate, promptText, profileSource: 'device' as const },
          ...{ current: still, permission: still, checkReferences: pathsAllowed }
        }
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
  /**
   * Die Namen der Dateien und der Grund, wenn eine davon Zugangsdaten enthält oder sich nicht sagen lässt, welche es
   * sind; sonst `undefined`. Dann bekommt das Gerät keinen Inhalt und gibt die Änderung nicht frei: Das wäre blind.
   */
  async function withheld(request: Pending): Promise<{ subject: string; held: RemoteHeld } | undefined> {
    const asked = requestFiles(request)
    if (!asked) return undefined
    const { names: subject, files } = asked
    if (!files) return { subject, held: { reason: 'unclear-files', files: [] } }
    const listed = await Promise.all(files.map(async ({ paths }) => Promise.all(paths.map(isCredential))))
    const closed = files.filter((_file, index) => listed[index]!.includes(true)).map(({ name }) => name)
    return closed.length > 0 ? { subject, held: { reason: 'credential-file', files: closed } } : undefined
  }
  async function requestsSeen(pending: Pending[], requests: RemoteRequest[]): Promise<RemoteRequest[]> {
    const found = await Promise.all(pending.map(withheld))
    return requests.map((request, index) => {
      const instead = found[index]
      if (!instead) return request
      const { change: _change, ...rest } = request
      return { ...rest, ...instead, canApprove: false, forSession: false }
    })
  }
  return {
    /** Ob die nächste Nachricht in den laufenden Auftrag geht. */
    canSteer: () => working() && steers() && mine(),
    async read(): Promise<RemoteView | undefined> {
      const { idea, cwd } = item.entry
      const draft = idea && (await ideaDraft(files, cwd, idea))
      const before = messageVersion(item)
      const options = await optionsFor(item, sessions)
      const provider = sessions.providerFor(item.snapshot.providerId)
      const images = options && (await readsImages(provider, options.model, item.snapshot.sessionId))
      const running = runningState(item.snapshot)
      const requests = running.requests && (await requestsSeen(openRequests(item.snapshot), running.requests))
      if (!current()) return
      const ending = endingOf(item.snapshot)
      const runMs = runningFor(item)
      return {
        sequence: before,
        ...running,
        ...(requests && { requests }),
        ...(draft && { draft, publication: publisher.stateOf(item) }),
        status: waiting.statusOf(item, status()),
        history: arrivals.on(item, treePage(sessions, item, promptText), waiting.arrivedAs(item)),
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
        writable: !!options && writable() && item.permits(options) && before === messageVersion(item)
      }
    },
    async act(input: RemoteSessionAction): Promise<RemoteReceipt> {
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
        return receipt(await item.interrupt({ sessionId: state.sessionId, runId: state.runId }, 'interactive'))
      if (messageVersion(item) !== input.sequence) return { reason: 'changed' }
      const request = state.pending.find(
        (value) => value.requestId === input.requestId && value.actionId === input.actionId
      )
      if (!request) return { reason: 'changed' }
      // Auch wenn ein Gerät die Anzeige umgeht: Was es nicht sah, gibt es nicht frei.
      const approves = input.decision === 'approve' || input.decision === 'approve-session'
      if (approves && (await withheld(request)) !== undefined) return { reason: 'unsuited' }
      if (messageVersion(item) !== input.sequence) return { reason: 'changed' }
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
    /** `request`: Die Kennung des Auftrags; so steht er auch im Verlauf. Eine verfallene geht unter ihrer alten noch einmal. */
    send: (
      prompt: string,
      sequence: number,
      { request = crypto.randomUUID(), attached, mayStart }: DeviceMessage
    ): Promise<RemoteReceipt> =>
      waiting.resend(item, { request, attached, sender }, (id, all) =>
        hand(prompt, sequence, { request: id, attached: all, mayStart })
      )
  }
}
