/**
 * „In neuem Chat fortsetzen“ vom Handy (remote-control/11): die erste Nachricht aus einer Session, die das Handy nur
 * liest. Es nennt Kennung und Teile; den Text setzt der Rechner zusammen, und er geht nur in den neuen Chat. Die
 * Vorlage wird gelesen, sonst nichts: Hier gibt es keinen Weg, sie anzuschreiben, zu beenden oder fortzusetzen.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RemoteStart, RemoteStartRefusal } from '../../shared/remote'
import { sessionHandover, type NativeSessions } from '../sessions'
import { chatHistory } from '../../shared/remote/chat-history'
import { steadyHistory } from './history'
import type { RemoteSources } from './sources'
import type { remoteSessions, RemoteTarget } from './visible-sessions'

type ContinuationSource = NonNullable<RemoteStart['source']>

export function remoteContinuation(
  { list, promptText }: Pick<RemoteSources, 'list' | 'promptText'>,
  remote: Pick<ReturnType<typeof remoteSessions>, 'isOpen' | 'latest'>,
  sessions: Pick<NativeSessions, 'find'>,
  /** Die Session, die der Rechner diesem Handy unter der Kennung gezeigt hat. */
  targetOf: (id: string) => RemoteTarget | undefined
) {
  /** Warum die Vorlage gerade nicht dienen kann. Vor und nach dem Lesen gefragt: Sie kann inzwischen weg sein. */
  async function refusal(
    target: RemoteTarget | undefined,
    root: AbsolutePath
  ): Promise<RemoteStartRefusal | undefined> {
    if (!target) return { reason: 'no-history' }
    const { path } = target.environment
    if (!remote.isOpen(path)) return { reason: 'closed' }
    // In einen Chat schreibt das Handy selbst, nur aus dem Hauptchat zweigt anderes ab. Ein Verlauf wechselt nie das Projekt.
    if (path !== root || (target.session.kind === 'native' && !target.main)) return { reason: 'changed' }
    if (target.main) return 'value' in sessions.find(root, target.session.id) ? undefined : { reason: 'no-history' }
    const latest = await remote.latest({ ...target, open: true }).catch(() => undefined)
    return latest ? undefined : { reason: 'no-history' }
  }

  /** Die erste Nachricht des neuen Chats im Projekt `root`, sonst der Grund; `from`: der Hauptchat, aus dem er abzweigt. */
  return async (
    { session, parts }: ContinuationSource,
    root: AbsolutePath,
    prompt: string
  ): Promise<{ value: string; from?: SessionId } | RemoteStartRefusal> => {
    const target = targetOf(session)
    const refused = await refusal(target, root)
    if (refused || !target) return refused ?? { reason: 'no-history' }
    const deps = {
      cwdInEnvironment: list.cwdInEnvironment,
      historyOf: target.main
        ? async () => {
            const chat = sessions.find(root, target.session.id)
            return { value: 'value' in chat ? chatHistory(chat.value, promptText) : [] }
          }
        : steadyHistory(list.sessionHistory),
      promptText
    }
    const text = await sessionHandover(deps, root, { sessionId: target.session.id, prompt, parts })
    const gone = await refusal(target, root)
    if (gone || 'reason' in text) return gone ?? text
    return target.main ? { ...text, from: target.session.id } : text
  }
}
