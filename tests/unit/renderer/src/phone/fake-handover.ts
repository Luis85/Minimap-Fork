/** Die Übergabe an den Autopiloten am nachgestellten Rechner (`fake-computer.ts`). */
import type { RemoteHanded, RemoteHandover, RemotePullList } from '@src/shared/remote/pulls'

export function fakeHandover(pulls: Pick<RemotePullList, 'rows'>, allowed: () => boolean) {
  /** Antworten der Reihe nach; ohne Eintrag gelingt sie. */
  const handed: (RemoteHanded | 'lost')[] = []
  function hand({ pull, move }: RemoteHandover): Response {
    if (!allowed()) return new Response('', { status: 403 })
    const answer = handed.shift() ?? {}
    if (answer === 'lost') throw new TypeError('Failed to fetch')
    const row = pulls.rows.find(({ id }) => id === pull)
    if (row && !answer.reason) {
      delete row.ready
      delete row.handover
      delete row.question
      Object.assign(row, move === 'take-back' ? { ready: true } : { handover: 'queued' })
    }
    return Response.json(answer)
  }
  return { handed, hand }
}
