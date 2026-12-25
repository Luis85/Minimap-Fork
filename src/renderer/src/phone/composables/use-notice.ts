/**
 * Der Tipp auf eine Meldung: Die Seite geht zu der Session oder dem Pull Request, der sie auslöste. Ist sie offen, sagt es
 * ihr der Service Worker, sonst steht es in der Adresse, mit der er sie öffnet.
 */
import { onScopeDispose, shallowRef, watch, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemotePull } from '../../../../shared/remote/pulls'
import { noticeIn, type NoticeTarget } from '../notice'

interface Notice {
  rows: Readonly<Ref<readonly RemoteRow[] | undefined>>
  pulls: Readonly<Ref<readonly RemotePull[] | undefined>>
  /** Lädt die Liste der Pull Requests, die es nur in ihrem Reiter gibt. */
  showPulls: () => void
  openSession: (row: RemoteRow) => void
  openPull: (pull: RemotePull) => void
}

export function useNotice({ rows, pulls, showPulls, openSession, openPull }: Notice): void {
  const wanted = shallowRef<NoticeTarget>()
  function take(text: unknown): void {
    const target = noticeIn(text)
    if (!target) return
    wanted.value = target
    if (target.kind === 'pull') showPulls()
  }
  /** Was es nicht mehr gibt, öffnet nichts. */
  watch([wanted, rows, pulls], ([target]) => {
    const list = target?.kind === 'pull' ? pulls.value : rows.value
    if (!target || !list) return
    wanted.value = undefined
    const session = target.kind === 'session' && rows.value?.find(({ id }) => id === target.id)
    const pull = target.kind === 'pull' && pulls.value?.find(({ id }) => id === target.id)
    if (session) openSession(session)
    else if (pull) openPull(pull)
  })
  const heard = ({ data }: MessageEvent): void => {
    if (data && typeof data === 'object' && 'open' in data) take(data.open)
  }
  // Ohne vertrauenswürdiges Zertifikat gibt es keinen Service Worker und keine Meldungen.
  const worker = 'serviceWorker' in navigator ? navigator.serviceWorker : undefined
  worker?.addEventListener('message', heard)
  onScopeDispose(() => worker?.removeEventListener('message', heard))
  if (noticeIn(location.hash)) {
    take(location.hash)
    history.replaceState(history.state, '', '/')
  }
}
