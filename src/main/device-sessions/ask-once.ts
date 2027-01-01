/**
 * Bittet den Menschen im Chat um etwas, das über diesen Aufruf hinaus gilt (remote-control/138, 143, 238): je Chat steht eine
 * Bitte offen, auch wenn der Agent mehrmals fragt, und nach einem Nein fragt derselbe Auftrag nicht noch einmal.
 */
import { PERMISSION_WAIT_MS } from '../../shared/agent-api/operations/wake-your-own-chat'
import type { SessionId } from '../../shared/brands'
import type { NativeItem, RemoteSources } from './sources'

type AskDenied = 'declined' | 'pending' | 'unavailable'
/** `by`: das gekoppelte Gerät, das Ja sagte; am Rechner keines. */
type Approved = (by: string | undefined) => boolean | Promise<boolean>

export function askOnce(kind: 'events' | 'pages' | 'links', { clock, log }: Pick<RemoteSources, 'clock' | 'log'>) {
  /** Offene Bitten je Chat; eine beantwortete bleibt nicht stehen. */
  const asking = new Map<SessionId, Promise<'approved' | AskDenied>>()
  /** In welchem Auftrag der Mensch ablehnte. */
  const declined = new Map<SessionId, string>()

  async function ask(item: NativeItem, subject: string, approved: Approved) {
    const { snapshot } = item
    if (snapshot.phase !== 'active') return 'unavailable'
    const { sessionId, runId } = snapshot
    if (declined.get(sessionId) === runId) return 'declined'
    let answeredBy: string | undefined
    const answer = await item.ask(kind, subject, (by) => (answeredBy = by))
    if (answer === 'declined') declined.set(sessionId, runId)
    if (answer !== 'approved') return answer === 'declined' ? 'declined' : 'pending'
    return (await approved(answeredBy)) ? 'approved' : 'unavailable'
  }

  /** `approved` hält das Ja fest und sagt, ob es gelang. */
  return async (item: NativeItem, subject: string, approved: Approved): Promise<'approved' | AskDenied> => {
    const { sessionId } = item.snapshot
    let open = asking.get(sessionId)
    if (!open) {
      open = ask(item, subject, approved)
        .catch((error: unknown): AskDenied => {
          log.error('remote-control.ask-once', error)
          return 'unavailable'
        })
        .finally(() => asking.delete(sessionId))
      asking.set(sessionId, open)
    }
    return (await Promise.race([open, clock.wait(PERMISSION_WAIT_MS)])) ?? 'pending'
  }
}
