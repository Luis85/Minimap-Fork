/** Was beim Laden der Chats auffiel, für Fenster und Handy (remote-control/375). */
import type { AbsolutePath } from '../../shared/brands'
import type { ChatNotice } from '../../shared/sessions/chat-notices'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeHistory } from '../ports/native-history'

type Count = Partial<Record<ChatNotice['reason'], number>>

export const chatNotices = (store: Pick<NativeHistory, 'notices' | 'adopt'>) => ({
  /** Für diese Umgebung, dazu alles, was keiner zuzuordnen ist. */
  of: (root: AbsolutePath): ChatNotice[] =>
    store
      .notices()
      .filter(({ environment }) => environment === undefined || environment === root)
      .map(({ name, reason }) => (name === undefined ? { reason } : { name, reason })),
  /** Ob darin ein Chat liegen kann, der sich nicht lesen lässt; einer ohne bekannten Ordner kann überall liegen. */
  mayHideIn: (inside: (folder: string) => boolean): boolean =>
    store
      .notices()
      .some(
        ({ reason, environment }) =>
          (reason === 'corrupt' || reason === 'unsupported-version') &&
          (environment === undefined || inside(environment))
      ),
  /** Nur die Zahl je Art, ohne Namen: So viel darf jedes gekoppelte Gerät wissen. */
  count(): Count | undefined {
    const found: Count = {}
    for (const { reason } of store.notices()) found[reason] = (found[reason] ?? 0) + 1
    return Object.keys(found).length ? found : undefined
  },
  adopt: (): NativeReply<true> => store.adopt()
})
