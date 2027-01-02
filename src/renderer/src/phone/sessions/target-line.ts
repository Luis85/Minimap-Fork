/**
 * Die zweite Zeile über dem verknüpften Eingabefeld (remote-control/269): was gerade zu wissen ist, sonst der Anfang der
 * letzten Nachricht. Freigaben und Fragen nennt sie nur; beantwortet werden sie im Chat.
 */
import type { RemoteText } from '../../../../shared/i18n/remote'
import type { RemoteHistory, RemoteRow, RemoteView } from '../../../../shared/remote'
import { questionParts } from '../../../../shared/sessions/native-question'
import { waitingText } from './row-words'
import { readOnlyWords } from './read-only-words'
import { dockOf, readOnlyReason } from './session-dock'

/** Mehr passt nie in eine Zeile. */
const MOST = 200

/** Der Anfang als ein Satzstück, ohne die Zeichen, mit denen Markdown beginnt oder hervorhebt. */
const opening = (text: string): string =>
  text
    .slice(0, MOST * 2)
    .replaceAll(/^\s*(?:#{1,6}|>|[-*])\s+/gm, '')
    .replaceAll(/\*\*|`/g, '')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .slice(0, MOST)

interface Known {
  kind: RemoteRow['kind']
  /** Ihre Zeile, solange sie in der Liste steht. */
  row: RemoteRow | undefined
  view: RemoteView | undefined
  history: RemoteHistory | undefined
  /** Der Rechner kennt die Session nicht mehr, etwa weil sie im Archiv liegt. */
  gone: boolean
  /** Eine eigene Nachricht ist unterwegs. */
  sending: string | undefined
}

/** Was offen ist und nur im Chat beantwortet wird. */
function asked({ view, row }: Known, t: RemoteText): string | undefined {
  const request = view?.requests?.[0]
  if (request?.kind === 'question') return questionParts(request).question
  if (request) return t.asks(t[request.kind], request.subject)
  if (view?.status !== 'needs-you') return undefined
  return (row && waitingText(row, t)) ?? t.toRequest
}

function lastWords({ history, row }: Known, t: RemoteText): string {
  const last = history?.entries.findLast((entry) => entry.kind === 'message' && !!entry.text.trim())
  if (last?.kind !== 'message') return row?.gist ?? ''
  return last.role === 'user' ? t.asks(t.you, opening(last.text)) : opening(last.text)
}

export function targetLine(known: Known, t: RemoteText): string {
  const { kind, view, gone, sending } = known
  if (gone) return t.gone
  if (sending !== undefined) return t.asks(t.sending, opening(sending))
  const reason = view && readOnlyReason(dockOf(kind, view))
  if (reason) return readOnlyWords(reason, view.place, t)
  const question = asked(known, t)
  if (question !== undefined) return opening(question)
  const waiting = view?.waiting?.messages.at(-1)
  if (waiting) return t.asks(view?.waiting?.paused ? t.waiting.paused : t.waiting.queued, opening(waiting.text))
  return lastWords(known, t)
}

/** Ob sie jetzt eine Nachricht annimmt; im Lauf wartet die am Rechner auf sein Ende. */
export function takesMessage(kind: RemoteRow['kind'], view: RemoteView): boolean {
  const dock = dockOf(kind, view)
  return dock === 'compose' ? view.writable || !!view.queues : dock === 'terminal' && view.writable
}
