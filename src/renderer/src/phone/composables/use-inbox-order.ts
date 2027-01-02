/** Schickt der Inbox einen Auftrag. Bleibt offen, ob er ankam, trägt derselbe beim nächsten Mal dieselbe Kennung. */
import type { RemoteInboxRow } from '../../../../shared/remote/inbox'
import { ref } from 'vue'
import type { InboxMove } from '../../../../shared/inbox-view'
import { actInInbox } from '../api/inbox'
import { useConnection } from './use-connection'

export function useInboxOrder() {
  const { send } = useConnection()
  /** Einer ist unterwegs. */
  const acting = ref(false)
  let open: { text: string; request: string } | undefined

  /** `project` nur für eine neue Unterhaltung. */
  async function act(move: InboxMove, project?: string): ReturnType<typeof actInInbox> {
    const text = JSON.stringify([project, move])
    if (open?.text !== text) open = { text, request: crypto.randomUUID() }
    acting.value = true
    const done = await actInInbox(send, { request: open.request, ...(project && { project }), move })
    acting.value = false
    if (done.reason !== 'uncertain') open = undefined
    return done
  }
  return { act, acting }
}

/** Eine bestehende Hauptunterhaltung fortsetzen, sonst mit der ersten Nachricht anlegen. */
export function sendMain(
  rows: RemoteInboxRow[] | undefined,
  act: ReturnType<typeof useInboxOrder>['act'],
  project: string,
  to: string,
  body: string
) {
  const main = rows?.find((row) => row.projectId === project && row.primary && row.lead === to)
  return main
    ? act({ kind: 'send', chat: main.id, to, body })
    : act({ kind: 'begin', primary: true, to, body }, project)
}
