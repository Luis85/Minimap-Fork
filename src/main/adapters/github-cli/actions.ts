import * as v from 'valibot'
import { stripVTControlCharacters } from 'node:util'
import { maskText } from '../../../shared/util/mask-secrets'
import { workflowRequest, workflowRun, type WorkflowRequest, type WorkflowReport } from '../../../shared/pr-actions'
import type { PrReply } from '../../ports/pull-request-git'
import type { GitHubCall, GitHubFailure } from './command'
import { api, loginOf, readPull, unreachable } from './pr-remote'
const list = v.object({ workflow_runs: v.array(workflowRun), total_count: v.number() })
const limit = 64000
type Command = Exclude<WorkflowRequest, { op: 'list' }>

/** `gh` und die Frage, warum sein letzter Aufruf ohne Antwort blieb. */
interface Asked {
  gh: GitHubCall
  /** Der Grund von `gh`; `otherwise`, wenn es antwortete, die Antwort aber nicht passte. */
  why<T>(otherwise: T): Promise<T | GitHubFailure>
}

function asking(call: GitHubCall): Asked {
  let last: { answered: boolean; reason?: GitHubFailure } = { answered: true }
  return {
    async gh(args, signal) {
      let reason: GitHubFailure | undefined
      const answer = await call(args, signal, (named) => (reason = named))
      last = { answered: answer !== undefined, ...(reason && { reason }) }
      return answer
    },
    why: async (otherwise) => (last.answered ? otherwise : (last.reason ?? (await unreachable(call))))
  }
}

async function logs({ gh, why }: Asked, input: Command): Promise<PrReply<WorkflowReport>> {
  const raw = await gh([
    'run',
    'view',
    String(input.run),
    '--repo',
    'github.com/' + input.repository,
    '--attempt',
    String(input.attempt),
    '--log-failed'
  ])
  if (typeof raw !== 'string') return { reason: await why('unavailable') }
  const clean = maskText(stripVTControlCharacters(raw))
  return { value: { kind: 'logs', text: clean.slice(-limit), truncated: clean.length > limit } }
}
async function runCommand(asked: Asked, root: string, input: Command): Promise<PrReply<WorkflowReport>> {
  const { gh, why } = asked
  const path = root + '/' + input.run
  const parsed = v.safeParse(workflowRun, await api(gh, path))
  if (!parsed.success) return { reason: await why('unavailable') }
  const run = parsed.output
  if (run.id !== input.run || run.head_sha !== input.head || run.run_attempt !== input.attempt)
    return { reason: 'stale' }
  if (run.status !== 'completed') return { reason: 'busy' }
  if (input.op === 'logs') return logs(asked, input)
  if (input.op === 'failed' && run.conclusion !== 'failure') return { reason: 'invalid' }
  const route = input.op === 'failed' ? '/rerun-failed-jobs' : '/rerun'
  // Ein Wiederholen ohne Antwort bleibt `unavailable`: Es kann angekommen sein.
  const ok = await api(gh, path + route, '--method', 'POST', '--silent')
  return ok === true ? { value: { kind: 'queued' } } : { reason: 'unavailable' }
}
/**
 * Jeder Abruf und jede Wiederholung bindet Konto, PR-Kopf und Repository erneut; beim Lesen das Konto nur, wenn der
 * Aufrufer eins nennt. Bleibt dabei eine Antwort aus, gilt der Grund von `gh`, etwa `rate-limit` oder `offline`, nie
 * `forbidden` oder `stale`: Sonst läse ein Agent gleich noch einmal und verschärfte das Limit.
 */
export async function workflows(
  call: GitHubCall,
  repository: string,
  input: WorkflowRequest
): Promise<PrReply<WorkflowReport>> {
  if (!v.is(workflowRequest, input) || input.repository !== repository) return { reason: 'forbidden' }
  const asked = asking(call)
  const { gh, why } = asked
  const login = await loginOf(gh)
  if (login === undefined) return { reason: await why('unavailable') }
  if (input.login !== undefined && input.login !== login) return { reason: 'forbidden' }
  const pr = await readPull(gh, repository, input.number)
  if (!pr || pr.head.sha !== input.head) return { reason: await why('stale') }
  const path = 'repos/' + repository + '/actions/runs'
  if (input.op !== 'list') return runCommand(asked, path, input)
  const result = v.safeParse(list, await api(gh, path + '?head_sha=' + input.head + '&per_page=100'))
  if (!result.success) return { reason: await why('unavailable') }
  const runs = result.output.workflow_runs.filter((run) => run.head_sha === input.head)
  return { value: { kind: 'runs', runs, more: result.output.total_count > runs.length } }
}
