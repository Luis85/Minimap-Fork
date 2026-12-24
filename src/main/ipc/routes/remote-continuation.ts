/**
 * „In neuem Chat fortsetzen“ vom Handy (remote-control/11): die erste Nachricht aus einer Session, die das Handy nur
 * liest. Es nennt Kennung und Teile; den Text setzt der Rechner zusammen, und er geht nur in den neuen Chat. Die
 * Vorlage wird gelesen, sonst nichts: Hier gibt es keinen Weg, sie anzuschreiben, zu beenden oder fortzusetzen.
 */
import type { AbsolutePath } from '../../../shared/brands'
import type { RemoteStart, RemoteStartRefusal, RemoteView } from '../../../shared/remote'
import { sessionHandover } from '../../sessions'
import type { RemoteSources } from './remote-control'
import type { remoteSessions, RemoteTarget } from './remote-sessions'

export type ContinuationSource = NonNullable<RemoteStart['source']>

/** Ob sich aus diesem Stand fortsetzen lässt: eine fremde Session eines offenen Projekts, die das Handy nur liest. */
export const continuable = ({ open, session }: RemoteTarget, { closed, terminal }: RemoteView): boolean =>
  open && !closed && !terminal && session.kind !== 'native'

export function remoteContinuation(
  { list, promptText }: Pick<RemoteSources, 'list' | 'promptText'>,
  remote: Pick<ReturnType<typeof remoteSessions>, 'isOpen' | 'latest'>,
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
    // In einen Chat schreibt das Handy selbst; und ein Verlauf wechselt nie das Projekt.
    if (target.session.kind === 'native' || path !== root) return { reason: 'changed' }
    const latest = await remote.latest({ ...target, open: true }).catch(() => undefined)
    return latest ? undefined : { reason: 'no-history' }
  }

  /** Die erste Nachricht des neuen Chats im Projekt `root`, sonst der Grund. */
  return async (
    { session, parts }: ContinuationSource,
    root: AbsolutePath,
    prompt: string
  ): Promise<{ value: string } | RemoteStartRefusal> => {
    const target = targetOf(session)
    const refused = await refusal(target, root)
    if (refused || !target) return refused ?? { reason: 'no-history' }
    const deps = { cwdInEnvironment: list.cwdInEnvironment, historyOf: list.sessionHistory, promptText }
    const read = () => sessionHandover(deps, root, { sessionId: target.session.id, prompt, parts })
    const first = await read()
    // Leer ist der Verlauf auch, wenn die Datei beim Lesen wuchs: dann einmal neu.
    const text = 'reason' in first && first.reason === 'no-history' ? await read() : first
    return (await refusal(target, root)) ?? text
  }
}
