/**
 * Was in einer Unterhaltung noch zu tun ist, wie das Handy es zeigt (remote-control/80, 504): die Zustellungen an Agenten
 * des Projekts, die Nachrichten an den mitgelieferten Agenten und jede Nachricht des Nutzers, zu der es noch keines von
 * beiden gibt. Nach dem Senden steht darum immer ein Stand da, auch wenn nichts begann.
 */
import type { Delivery, DeliveryReason, DeliverySnapshot } from '../../../../shared/agent-inbox/delivery'
import { isProviderStop } from '../../../../shared/agent-inbox/delivery'
import { deliveryActions, needsDecision } from '../../../../shared/agent-inbox/delivery-actions'
import type { InboxSnapshot } from '../../../../shared/agent-inbox/model'
import { INBOX_OWNER } from '../../../../shared/agent-inbox/questions'
import { SHIPPED_AGENT_ADDRESS, SHIPPED_AGENT_ID } from '../../../../shared/agent-profiles/shipped-agent'
import type { AgentHalt, AgentOverview, AgentWork } from '../../../../shared/contract/minimap-agents'
import type { InboxOrder, InboxWhy } from '../../../../shared/inbox-view'

type Thread = InboxSnapshot['threads'][number]
type State = Pick<
  DeliverySnapshot,
  'deliveries' | 'settings' | 'pausedThreads' | 'pausedAgents' | 'chains' | 'journalAvailable'
>

/** Der Stand der Inbox eines Ordners, aus dem die Aufträge entstehen. */
export interface OrderSources {
  delivery: State
  /** Das Journal ist gerade nur gesperrt (`busy`) oder bis zum Neustart ausgefallen (`failed`). */
  journal: 'busy' | 'failed' | undefined
  /** Der mitgelieferte Agent, wenn er in diesem Ordner antwortet. */
  shipped: Pick<AgentOverview, 'halted' | 'status' | 'work'> | undefined
  profiles: InboxSnapshot['profiles']
  nameOf: (address: string) => string
  now: number
}

/** So lange darf eine Nachricht ohne Auftrag sein, bis sie als nicht gestartet gilt. */
const PICKED_UP_MS = 60_000

const reasons: Partial<Record<DeliveryReason, InboxWhy>> = {
  'hour-limit': 'limit',
  'agent-limit': 'limit',
  'queue-limit': 'limit',
  'active-limit': 'limit',
  'activation-limit': 'limit',
  'delegation-limit': 'limit',
  'chain-timeout': 'timeout',
  timeout: 'timeout',
  unauthorized: 'rights',
  'permission-contact-unavailable': 'rights',
  'recipient-busy': 'busy',
  'session-busy': 'busy',
  mailbox: 'mailbox',
  interrupted: 'interrupted',
  'model-missing': 'model',
  'model-without-tools': 'model',
  'journal-unavailable': 'journal',
  'source-changed': 'unstarted'
}
const whyOfReason = (reason: DeliveryReason | undefined): InboxWhy | undefined =>
  reason && (reasons[reason] ?? (isProviderStop(reason) ? 'account' : undefined))

/** Was der Nutzer anhielt; es gilt auch für einen Auftrag, der noch auf seinen Start wartet. */
function pauseOf(row: Delivery, { settings, pausedThreads, pausedAgents, chains }: State): InboxWhy | undefined {
  if (settings.paused) return 'paused'
  const chain = chains?.find(({ correlationId }) => correlationId === row.correlationId)
  const held = pausedThreads.includes(row.threadId) || !!pausedAgents?.includes(row.recipient) || !!chain?.paused
  return held ? 'agent-paused' : undefined
}

function whyOf(row: Delivery, state: State): InboxWhy | undefined {
  if (row.status === 'running') return undefined
  if (!state.journalAvailable) return 'journal'
  if (row.status !== 'queued' && row.status !== 'awaiting_approval') return whyOfReason(row.reason)
  const paused = pauseOf(row, state)
  if (paused || row.status !== 'queued') return paused
  const running = state.deliveries.filter(({ status }) => status === 'running')
  const taken = running.some(({ threadId, recipient }) => threadId === row.threadId || recipient === row.recipient)
  return taken || running.length >= state.settings.concurrent ? 'busy' : undefined
}

/** Die Zustellung lief nicht an, und der Nutzer hat sie nicht verworfen. */
const isDropped = ({ status, reason }: Delivery) =>
  status === 'canceled' && (reason === 'unauthorized' || reason === 'source-changed')

function deliveryOrder(row: Delivery, latest: string | undefined, { delivery, nameOf }: OrderSources): InboxOrder[] {
  const { id, recipient, status } = row
  const dropped = isDropped(row) && row.messageId === latest
  if (status === 'completed' || (status === 'canceled' && !dropped)) return []
  // Ein bestätigtes Ende ist schon eine Entscheidung; eine verlangte Freigabe steht als offene Frage da.
  if (row.reason === 'resolved' || row.reason === 'permission-required') return []
  const why = whyOf(row, delivery)
  const actions = [...deliveryActions(row)]
  // Wer hier starten oder wiederholen kann, muss dafür nicht an den Rechner.
  const here = actions.includes('run') || actions.includes('retry')
  return [
    {
      id,
      agent: nameOf(`agent:${recipient}`),
      state: status === 'awaiting_approval' ? 'approval' : status === 'canceled' ? 'blocked' : status,
      actions,
      ...(why && { why }),
      ...(needsDecision(row) && !here && { elsewhere: true as const })
    }
  ]
}

const halts: Record<AgentHalt, Pick<InboxOrder, 'state' | 'why'>> = {
  'window-closed': { state: 'approval' },
  'inbox-paused': { state: 'queued', why: 'paused' },
  'agent-paused': { state: 'queued', why: 'agent-paused' },
  'chat-paused': { state: 'queued', why: 'agent-paused' },
  'delivery-waiting': { state: 'queued', why: 'locked' },
  'delivery-journal-unavailable': { state: 'blocked', why: 'journal' }
}

/** Wartet diese Nachricht an den mitgelieferten Agenten auf den Start des Nutzers? */
export const awaitsStart = ({ state, halted }: AgentWork): boolean => state === 'queued' && halted === 'window-closed'

function workOrder(work: AgentWork, latest: string | undefined, agent: string): InboxOrder[] {
  const { message: id, state, fault, halted, stoppable } = work
  // Ein altes Scheitern ist erledigt, sobald es im Chat weiterging.
  if (state === 'canceled' || (state === 'failed' && id !== latest)) return []
  if (state === 'running') return [{ id, agent, state, actions: ['stop'] }]
  if (state === 'failed') {
    const why = fault === 'folder-missing' ? 'unstarted' : whyOfReason(fault as DeliveryReason | undefined)
    return [{ id, agent, state, actions: [], ...(why && { why }) }]
  }
  const actions: InboxOrder['actions'] = awaitsStart(work) ? ['run', ...(stoppable ? (['cancel'] as const) : [])] : []
  return [{ id, agent, actions, ...(halted ? halts[halted] : { state: 'queued' as const }) }]
}

/** Die letzte Nachricht des Nutzers, wenn seither niemand schrieb. */
function latestOwn({ lifecycle, messages }: Thread) {
  const last = messages.at(-1)
  return lifecycle === 'open' && last?.from === INBOX_OWNER ? last : undefined
}

/** Der Stand einer Nachricht, zu der es keinen Auftrag gibt: Gerade erst geschickt wartet sie, danach begann nichts. */
function unmatched(address: string, createdAt: string, sources: OrderSources): Pick<InboxOrder, 'state' | 'why'> {
  const { journal, shipped, profiles, delivery, now } = sources
  if (journal === 'failed') return halts['delivery-journal-unavailable']
  if (journal === 'busy') return halts['delivery-waiting']
  if (address === SHIPPED_AGENT_ADDRESS && shipped?.halted) return halts[shipped.halted]
  if (address === SHIPPED_AGENT_ADDRESS && shipped?.status === 'journal-unavailable')
    return halts['delivery-journal-unavailable']
  if (profiles.some(({ id, provider }) => `agent:${id}` === address && provider === 'mailbox'))
    return { state: 'queued', why: 'mailbox' }
  if (delivery.settings.paused) return halts['inbox-paused']
  const fresh = now - Date.parse(createdAt) < PICKED_UP_MS
  return fresh ? { state: 'queued' } : { state: 'blocked', why: 'unstarted' }
}

/** Die offenen Aufträge einer Unterhaltung in der Folge, in der sie entstanden. */
export function ordersOf(thread: Thread, sources: OrderSources): InboxOrder[] {
  const { delivery, shipped, nameOf } = sources
  const own = latestOwn(thread)
  const rows = delivery.deliveries.filter(({ threadId }) => threadId === thread.id)
  const work = (shipped?.work ?? []).filter(({ chat }) => chat === thread.id)
  const isKnown = (address: string) =>
    rows.some(({ messageId, recipient }) => messageId === own?.id && `agent:${recipient}` === address) ||
    (address === SHIPPED_AGENT_ADDRESS && work.some(({ message }) => message === own?.id))
  const missing = (own?.to ?? []).filter(
    (address) =>
      address.startsWith('agent:') && (own?.expectsResponse || address === SHIPPED_AGENT_ADDRESS) && !isKnown(address)
  )
  return [
    ...rows.flatMap((row) => deliveryOrder(row, own?.id, sources)),
    ...work.flatMap((one) => workOrder(one, own?.id, nameOf(SHIPPED_AGENT_ADDRESS))),
    ...missing.map((address) => ({
      id: own!.id,
      agent: nameOf(address),
      actions: [],
      ...unmatched(address, own!.createdAt, sources)
    }))
  ]
}

/** Antwortet hier der mitgelieferte Agent? Ein Profil des Projekts mit seiner Kennung geht vor. */
export const shippedIn = (agents: readonly AgentOverview[], profiles: InboxSnapshot['profiles']) =>
  profiles.some(({ id }) => id === SHIPPED_AGENT_ID) ? undefined : agents.find(({ id }) => id === SHIPPED_AGENT_ID)
