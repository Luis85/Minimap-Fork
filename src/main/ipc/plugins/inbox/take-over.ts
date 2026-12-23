/**
 * Eine Session mit Terminal der App für eine beantwortete Rückfrage anhalten (agent-inbox/13): Das Fenster hängt sich
 * an jede Hintergrund-Session von selbst an, die Leihe bekäme der Koordinator dann nie. Derselbe Weg wie „Beenden“:
 * erst trennen, dann `stop`; solange hängt sich kein Fenster neu an, und nie schreiben zwei Prozesse.
 */
import type { SessionId } from '../../../../shared/brands'
import { messages } from '../../../../shared/i18n/current'
import type { Sessions } from '../../../sessions'
import type { Terminals } from '../../../terminal'

interface Parts {
  terminals: Pick<Terminals, 'stopSession' | 'closeTerminal'>
  sessions(): Pick<Sessions, 'forgetLocation' | 'schedulePush'>
}

export function takeOverFromTerminal({ terminals, sessions }: Parts) {
  /** `true` nur, wenn `stop` lief und die Session angehalten hat; ein fremdes Beenden zählt nicht. */
  return async (id: SessionId, stop: () => Promise<unknown>): Promise<boolean> => {
    let stopped = false
    await terminals.stopSession(id, async () => {
      const failure = await terminals.closeTerminal(id)
      if (failure) return { ok: false, failure }
      stopped = (await stop()) === true
      sessions().forgetLocation(id)
      sessions().schedulePush()
      if (stopped) return { ok: true, stopped }
      return { ok: false, failure: { kind: 'busy', message: messages().failures.rename.changing } }
    })
    return stopped
  }
}
