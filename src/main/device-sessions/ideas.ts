/** Wohin ein Draft-PR ginge, und der Auftrag dazu für eine Idee (remote-control/22); die Arbeit macht `idea-publisher.ts`. */
import type { RemotePublished } from '../../shared/remote/publish'
import { nativeStatus } from '../../shared/sessions/native-session'
import type { RemoteIdeas } from '../ports/remote-control'
import { answeredOnce } from './answered-once'
import type { IdeaPublisher } from './idea-publisher'
import type { NativeItem } from './sources'

type Find = (id: string) => NativeItem | undefined

/** `find`: die Idee, solange ihr Projekt offen ist und die Freigabe läuft; `chatOf` ebenso jeder native Chat. */
export function remoteIdeas(publisher: IdeaPublisher, find: Find, chatOf: Find): RemoteIdeas {
  async function publish(
    { id, repository, isPublic }: Parameters<RemoteIdeas['publish']>[0],
    authorized: () => boolean
  ): Promise<RemotePublished> {
    const item = find(id)
    if (!item || !authorized()) return { reason: 'gone' }
    // Der Agent schreibt gerade am Entwurf; wartet er auf eine Antwort, steht der Stand fest.
    if (nativeStatus(item.snapshot) === 'running') return { reason: 'busy' }
    const done = await publisher.publish(item, { repository, isPublic }, () => authorized() && find(id) === item)
    return 'value' in done ? { number: done.value } : done
  }
  return {
    async place(id) {
      const item = chatOf(id)
      if (!item) return { reason: 'gone' }
      const place = await publisher.place(item)
      return 'value' in place ? place.value : place
    },
    publish: answeredOnce(publish)
  }
}
