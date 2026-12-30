/** Checks und Bitten um Zugriff aus Sicht der Handyseite (checks/14). Teil von `fake-computer.ts`. */
import {
  checkContentPath,
  type RemoteAccess,
  type RemoteAccessDecision,
  type RemoteCheck,
  type RemoteCheckContent,
  type RemoteCheckOrder,
  type RemoteCheckProject,
  type RemoteCheckRefusal
} from '@src/shared/remote/checks'
import type { RemotePullCheckDone } from '@src/shared/remote/pull-checks'

export const remoteCheck = (part: Partial<RemoteCheck> = {}): RemoteCheck => ({
  ...{ name: 'lint', title: 'Lint', required: false, approval: 'granted', automatic: 'off' },
  ...{ on: ['pull-requests.opened'], events: ['pull-requests.opened'] },
  workflow: { id: 'checks:lint', version: '2', file: 'checks:lint@2.published.bpmn' },
  ...{ runs: [], asks: [] },
  ...part
})

/** `control`: ob das Handy freigeben darf; `refuse`: warum ein Auftrag nicht gilt. */
export function fakeChecks(state: { control: boolean }) {
  const projects: RemoteCheckProject[] = []
  const access: RemoteAccess[] = []
  /** Der Inhalt eines Checks vor der Freigabe, je Name. */
  const contents = new Map<string, RemoteCheckContent>()
  const answers = {
    refuse: undefined as RemoteCheckRefusal | undefined,
    /** Was aus der Änderung an einem Check eines Pull Requests wird. */
    changed: { pushed: true } as RemotePullCheckDone
  }
  const forbidden = () => new Response('', { status: 403 })
  const decided = (carryOut: () => void): Response => {
    if (!state.control) return forbidden()
    if (answers.refuse) return Response.json({ reason: answers.refuse }, { status: 409 })
    carryOut()
    return new Response(null, { status: 204 })
  }
  function order({ project, name, order: kind, events, verdict }: RemoteCheckOrder): Response {
    const check = projects.find(({ id }) => id === project)?.overview?.checks.find((one) => one.name === name)
    return decided(() => {
      if (!check) return
      if (kind === 'approve') check.approval = 'granted'
      if (kind === 'revoke') check.approval = 'missing'
      if (events) check.events = events
      if (kind === 'switch-on') check.automatic = 'on'
      if (kind === 'switch-off') check.automatic = 'off'
      if (verdict) check.asks = check.asks.filter(({ run }) => run !== verdict.run)
      if (kind === 'run') check.runs.unshift({ run: 'neu', state: 'running', startedAt: Date.now(), durationMs: 0 })
    })
  }
  return {
    checks: { projects, access, contents, answers },
    list: () => Response.json(projects),
    listAccess: () => (state.control ? Response.json(access) : forbidden()),
    order,
    change: () => (state.control ? Response.json(answers.changed) : forbidden()),
    decide: (_: RemoteAccessDecision) => decided(() => access.splice(0)),
    read(path: string): Response | undefined {
      for (const { id } of projects)
        for (const [name, content] of contents)
          if (path === checkContentPath(id, name)) return state.control ? Response.json(content) : forbidden()
      return undefined
    }
  }
}
