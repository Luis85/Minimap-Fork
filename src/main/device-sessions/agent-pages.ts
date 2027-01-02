/**
 * Ein Agent bittet in seinem Chat darum, dass die Chats seines Projekts Berichte anlegen dürfen (remote-control/143). Das
 * Ja schaltet denselben Schalter ein wie am Rechner; wer ihn ausschaltet, wird nicht wieder gefragt.
 */
import { basename } from 'node:path'
import type { RequestPagesRefusal } from '../../shared/agent-api/operations/ask-to-publish-pages'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import { processLanguage } from '../../shared/i18n/current'
import { remoteText } from '../../shared/i18n/remote'
import type { NativeSessions } from '../sessions'
import { askOnce } from './ask-once'
import type { RemoteSources } from './sources'

export type AskForPages = (chat: {
  environment: AbsolutePath
  /** Der Chat, dessen Agent fragt; er steht im Token, nie in der Eingabe. */
  session: SessionId
}) => Promise<{ value: { allowed: true } } | { reason: RequestPagesRefusal }>

export function askForPages(
  sessions: NativeSessions,
  { agentPages, clock, log }: Pick<RemoteSources, 'agentPages' | 'clock' | 'log'>
): AskForPages {
  const ask = askOnce('pages', { clock, log })
  return async ({ environment: root, session }) => {
    const found = sessions.find(root, session)
    if ('reason' in found) return { reason: 'no-own-chat' }
    const pages = agentPages()
    const listed = await pages?.list({ root })
    if (!pages || !listed || 'reason' in listed) return { reason: 'unavailable' }
    const { access } = listed.value
    if (access === 'on') return { value: { allowed: true } }
    if (access === 'off') return { reason: 'not-allowed' }
    const question = remoteText(processLanguage()).reports.ask(basename(root))
    const answer = await ask(found.value, question, async () => 'value' in (await pages.allow({ root, on: true })))
    return answer === 'approved' ? { value: { allowed: true } } : { reason: answer }
  }
}
