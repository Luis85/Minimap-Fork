/** Wie die Checks eines Projekts in der Liste stehen (checks/14): was auf den Menschen wartet zuerst. Rein. */
import type { RemoteAccess, RemoteCheck, RemoteCheckProject } from '../../../../shared/remote/checks'
import type { RemoteGrant } from '../../../../shared/remote/grants'
import type { CheckPlace } from '../route'

/** Unter diesen Kennungen stehen Ansicht und Zeile. */
export const checkKey = ({ project, name, pull }: CheckPlace): string =>
  `check ${project}/${name}${pull === undefined ? '' : `/${pull}`}`
export const accessKey = ({ projectId, request: { holder, since } }: RemoteAccess): string =>
  `access ${projectId}/${holder.kind === 'agent' ? holder.agentId : holder.clientId}/${since}`

const lacksApproval = ({ approval }: RemoteCheck): boolean => approval === 'missing' || approval === 'changed'
export const waitsForYou = (check: RemoteCheck): boolean =>
  check.asks.length > 0 || lacksApproval(check) || check.automatic === 'paused'

interface CheckGroups {
  access: RemoteAccess[]
  grants: RemoteGrant[]
  waiting: RemoteCheck[]
  pulls: RemoteCheck[]
  manual: RemoteCheck[]
}

/** Bittet ein Agent schon um dieselbe Fassung, steht nur seine Bitte da: Sie nennt auch den Grund. */
export function checkGroups(
  { id, overview }: RemoteCheckProject,
  access: readonly RemoteAccess[],
  grants: readonly RemoteGrant[]
): CheckGroups {
  const checks = overview?.checks ?? []
  const asked = grants.filter(
    ({ projectId, request }) => projectId === id && checks.some(({ workflow }) => workflow.id === request.workflow.id)
  )
  const isAsked = ({ workflow }: RemoteCheck): boolean =>
    asked.some(({ request }) => request.workflow.id === workflow.id && request.workflow.version === workflow.version)
  const resting = checks.filter((check) => !waitsForYou(check))
  return {
    access: access.filter(({ projectId }) => projectId === id),
    grants: asked,
    waiting: checks.filter((check) => waitsForYou(check) && !isAsked(check)),
    pulls: resting.filter(({ automatic }) => automatic === 'on'),
    manual: resting.filter(({ automatic }) => automatic !== 'on')
  }
}
