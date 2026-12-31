/** Stamm und Stand der Inbox für Leser außerhalb eines Fensters: `inbox-chats` und `agent-profiles`. */
import { SHIPPED_AGENT_ID, SHIPPED_AGENT_NAME } from '../../../../shared/agent-profiles/shipped-agent'
import type { InboxSnapshot } from '../../../../shared/agent-inbox/model'
import type { AbsolutePath } from '../../../../shared/brands'
import type { InboxContact } from '../../../../shared/inbox-view'
import type { InboxCoordinator, InboxReadModel } from '../../../agent-inbox'

export interface InboxSources {
  coordinator: Pick<InboxCoordinator, 'resolve' | 'writable' | 'publish' | 'run'> | undefined
  model: Pick<InboxReadModel, 'subscribe' | 'reminders'>
}

export const unavailable = { reason: 'unavailable' } as const

/** Der Stamm der Inbox zum Ordner `context` mit ihrem Stand von der Platte. */
export async function openInbox({ coordinator, model }: InboxSources, context: AbsolutePath) {
  const found = await coordinator?.resolve(context)
  if (!found || 'reason' in found) return
  const { id, root } = found.value
  const reader = model.subscribe(root, () => {})
  try {
    return { id, root, snapshot: await reader.read() }
  } finally {
    reader.dispose()
  }
}

type Profile = InboxSnapshot['profiles'][number]
const rests = ({ activation, provider }: Profile): boolean => provider !== 'mailbox' && activation === 'disabled'
const contactOf = ({ id, name, description }: Profile): InboxContact => ({
  address: `agent:${id}`,
  name,
  ...(description && { role: description.slice(0, 120) })
})
/** Die deaktivierten Agenten: Ihnen schreibt niemand, ihre Sessions behalten sie (remote-control/535). */
export const restingOf = ({ profiles }: InboxSnapshot): InboxContact[] => profiles.filter(rests).map(contactOf)

/** An wen ein Mensch schreiben kann: die Agenten des Projekts, die etwas annehmen, und der mitgelieferte. */
export function contactsOf({ profiles }: InboxSnapshot): InboxContact[] {
  const own = profiles.filter((profile) => !rests(profile)).map(contactOf)
  if (profiles.some(({ id }) => id === SHIPPED_AGENT_ID)) return own
  return [{ address: `agent:${SHIPPED_AGENT_ID}`, name: SHIPPED_AGENT_NAME }, ...own]
}
