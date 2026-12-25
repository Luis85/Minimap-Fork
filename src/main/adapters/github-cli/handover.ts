/**
 * Die Übergabe an den Autopiloten auf GitHub (remote-control/23): ein Label am Pull Request. Ob ein Rechner angefangen
 * hat, sagt sein Anspruch, eine Referenz, die es je Pull Request nur einmal geben kann. Wer zurücknimmt, entfernt erst
 * das Label und sieht dann nach dem Anspruch; wer beansprucht, macht es umgekehrt. So bemerkt es immer einer von beiden.
 */
import * as v from 'valibot'
import { HANDOVER_LABEL, handoverOf } from '../../../shared/pull-request-handover'
import type { HandoverOrder, HandoverReply } from '../../ports/pull-request-git'
import type { GitHubCall } from './command'
import { api, item, readPull, unreachable } from './pr-remote'

const refs = v.array(v.object({ ref: v.string() }))

/** Ob ein Rechner den Pull Request beansprucht; ohne Antwort `undefined`. */
async function claimed(gh: GitHubCall, repository: string, number: number): Promise<boolean | undefined> {
  const name = `minimap/claims/${number}`
  const read = v.safeParse(refs, await api(gh, `repos/${repository}/git/matching-refs/${name}`))
  return read.success ? read.output.some(({ ref }) => ref === `refs/${name}`) : undefined
}

export async function handOver(gh: GitHubCall, repository: string, order: HandoverOrder): Promise<HandoverReply> {
  const { number, give, may } = order
  const labels = `repos/${repository}/issues/${number}/labels`
  const add = () => api(gh, labels, '-X', 'POST', '-f', `labels[]=${HANDOVER_LABEL}`)
  const read = async () => {
    const row = await readPull(gh, repository, number)
    return row && { pr: item(repository, row), from: row.head.repo?.full_name.toLowerCase() }
  }
  const [before, taken] = await Promise.all([read(), claimed(gh, repository, number)])
  if (!before || taken === undefined)
    return { reason: (await unreachable(gh)) === 'signed-out' ? 'signed-out' : 'github' }
  const { pr, from } = before
  const now = handoverOf(pr)
  if (taken || (now && now !== 'queued')) return { reason: 'started' }
  if (give === !!now) return { value: pr }
  if (give && from !== repository.toLowerCase()) return { reason: 'fork' }
  if (give && !may(pr)) return { reason: 'open' }

  if (give) await add()
  else await api(gh, `${labels}/${HANDOVER_LABEL}`, '-X', 'DELETE')
  if (!give && (await claimed(gh, repository, number))) {
    await add()
    return { reason: 'started' }
  }
  // Ob es ankam, sagt GitHub selbst, nicht die Antwort auf den Auftrag.
  const after = await read()
  if (!after) return { reason: 'uncertain' }
  return !!handoverOf(after.pr) === give ? { value: after.pr } : { reason: 'rights' }
}
