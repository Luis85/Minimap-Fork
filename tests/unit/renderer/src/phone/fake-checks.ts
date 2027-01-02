/** Checks und Bitten um Zugriff aus Sicht der Handyseite (checks/14). Teil von `fake-computer.ts`. */
import {
  checkContentPath,
  pullChecksPath,
  type RemoteAccess,
  type RemoteAccessDecision,
  type RemoteCheck,
  type RemoteCheckContent,
  type RemoteCheckDocument,
  type RemoteCheckOrder,
  type RemoteCheckProject,
  type RemoteCheckRefusal,
  type RemoteCheckGroupOrder,
  type RemoteCheckGroupRefusal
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
  /** Die eigenen Checks je Pull Request, unter Projekt und Kennung. */
  const ofPull = new Map<string, { project: string; checks: RemoteCheck[] }>()
  /** Der Inhalt eines Checks vor der Freigabe, je Name. */
  const contents = new Map<string, RemoteCheckContent>()
  /** Dokumente unter ihrer Adresse (checks/24). */
  const documents = new Map<string, RemoteCheckDocument>()
  const answers = {
    refuse: undefined as RemoteCheckRefusal | RemoteCheckGroupRefusal | undefined,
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
  function order({ project, pull, name, order: kind, events, verdict }: RemoteCheckOrder): Response {
    const checks = pull ? ofPull.get(pull)?.checks : projects.find(({ id }) => id === project)?.overview?.checks
    const check = checks?.find((one) => one.name === name)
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
  /** Eine offene Gruppe anlegen oder ändern (checks/25). */
  function saveGroup({ project, name, title, required }: RemoteCheckGroupOrder): Response {
    const groups = projects.find(({ id }) => id === project)?.overview?.groups
    return decided(() => {
      const known = groups?.find((one) => one.name === name)
      if (known) Object.assign(known, { title, required, revision: 'r2' })
      else groups?.push({ name: title.toLowerCase(), title, required, revision: 'r1' })
    })
  }
  return {
    checks: { projects, access, ofPull, contents, documents, answers },
    list: () => Response.json(projects),
    listAccess: () => (state.control ? Response.json(access) : forbidden()),
    order,
    saveGroup,
    change: () => (state.control ? Response.json(answers.changed) : forbidden()),
    decide: (_: RemoteAccessDecision) => decided(() => access.splice(0)),
    read(path: string): Response | undefined {
      const document = documents.get(path)
      if (document) return Response.json(document)
      const own = [...ofPull].find(([pull, { project }]) => path === pullChecksPath(project, pull))
      if (own) return Response.json({ overview: { checks: own[1].checks, groups: [], broken: [] } })
      const places: [project: string, pull?: string][] = [
        ...projects.map(({ id }): [string] => [id]),
        ...[...ofPull].map(([pull, { project }]): [string, string] => [project, pull])
      ]
      const content = [...contents].find(([name]) =>
        places.some(([project, pull]) => path === checkContentPath(project, name, pull))
      )
      if (content) return state.control ? Response.json(content[1]) : forbidden()
      return undefined
    }
  }
}
