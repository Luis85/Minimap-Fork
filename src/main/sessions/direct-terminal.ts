/** Startet die direkte Agenten-CLI im Terminal der Umgebung und reserviert ihren Arbeitsordner (sessions/76). */
import { gitFolder } from '../../shared/git/worktrees'
import { sameFolder } from '../../shared/path-containment'
import type { Disposable } from '../ports/disposable'
import type { CheckoutWriter, NativeFolders } from '../ports/native-folders'
import { randomUUID } from 'node:crypto'
import type * as v from 'valibot'
import { ROOT_ENTRY, sessionIdFrom, type AbsolutePath } from '../../shared/brands'
import { isCallRefusal } from '../../shared/cli-calls/types'
import type { shell } from '../../shared/contract/shell'
import type { WindowConnection } from '../ports/connection'
import type { ProviderPolicy, ProviderRegistry, SessionOwnership } from '../providers'
import type { Terminals } from '../terminal'
import type { ScopeOf } from '../page/connection-scope'
import type { WindowRegistry } from '../ports/window-registry'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { GitWorktrees } from '../ports/git'
import type { PathPlatform } from '../../shared/path-containment'

interface ShellDependencies {
  direct?: DirectParts
  terminals: Partial<Pick<Terminals, 'startCoreDirect' | 'isDirectTerminal'>>
  registry: Pick<WindowRegistry, 'environmentOf'>
  scopeOf: ScopeOf
  files: Pick<EnvironmentFiles, 'kind' | 'resolve'>
  worktrees: Pick<GitWorktrees, 'rootsOf'>
  pathPlatform: PathPlatform
}

export interface DirectParts {
  providers: Pick<ProviderRegistry, 'resolve'>
  policy: Pick<ProviderPolicy, 'allows'> & Partial<Pick<ProviderPolicy, 'attach'>>
  ownership: SessionOwnership
  nativeSessions: Pick<NativeFolders, 'claimWriter'>
}
type Input = v.InferOutput<typeof shell.startAgent.input>
type Output = v.InferOutput<typeof shell.startAgent.output>
const unavailable = { reason: 'unavailable' } as const
const denied = { reason: 'permission-required' } as const
const missing = { reason: 'no-folder' } as const

async function target(files: ShellDependencies['files'], root: AbsolutePath, folder = ROOT_ENTRY) {
  // resolve nimmt nur Einträge unterhalb der Umgebung an. Den Hauptordner prüft kind selbst.
  if (folder === ROOT_ENTRY) return (await files.kind(root, folder)) === 'folder' ? root : undefined
  const entry = await files.resolve(root, folder)
  if (entry.kind !== 'entry' || (await files.kind(root, folder)) !== 'folder') return
  return entry.target
}

interface Transfer {
  cwd: AbsolutePath
  permitted: () => boolean
  takeWriter: (direct?: CheckoutWriter) => Disposable
  recheck: () => Promise<boolean>
}

function destination(parts: ShellDependencies, root: AbsolutePath, input: Input, handoff?: Transfer) {
  return async () => {
    if (input.worktree) {
      if (input.folder || handoff) return undefined
      const known = parts.worktrees.rootsOf(root).find((path) => sameFolder(path, input.worktree!, parts.pathPlatform))
      return known ? gitFolder(known) : undefined
    }
    if (!handoff || handoff.cwd === root) return target(parts.files, root, input.folder)
    return parts.worktrees.rootsOf(root).includes(handoff.cwd) ? handoff.cwd : undefined
  }
}

/** Bei der Übergabe hält die Quelle bereits eine Reservierung bis zur Übernahme. */
async function reserveDirect(
  direct: DirectParts,
  root: AbsolutePath,
  cwd: AbsolutePath,
  owner: CheckoutWriter,
  handoff?: Transfer
) {
  if (handoff) return { value: undefined }
  const result = await direct.nativeSessions.claimWriter(root, cwd, { ...owner, attended: true })
  if ('reason' in result) return result.reason === 'missing-folder' ? missing : unavailable
  return result
}

/** Nur die lokale PTY bekommt eine ID. Ein späteres Öffnen bindet ausschließlich diese PTY wieder an. */
export async function startDirect(
  parts: ShellDependencies,
  page: WindowConnection,
  input: Input,
  handoff?: Transfer
): Promise<Output> {
  const { direct, registry, scopeOf } = parts
  const root = !page.isClosed() && registry.environmentOf(page)?.path
  if (!root) return { reason: 'no-environment' }
  const scope = scopeOf(page)
  const terminal = shellBackend(direct, input)
  if (!scope.alive || !direct || !terminal) return unavailable
  const choose = destination(parts, root, input, handoff)
  const cwd = await choose().catch(() => undefined)
  if (!cwd) return missing
  const allowed = () =>
    (!handoff || handoff.permitted()) &&
    scope.alive &&
    !page.isClosed() &&
    registry.environmentOf(page)?.path === root &&
    direct.providers.resolve(input.instanceId)?.terminal === terminal &&
    direct.policy.allows(root, { instanceId: input.instanceId, kind: 'terminal' }, cwd)
  if (!allowed()) return denied
  const launch = async () => {
    if (!allowed()) return denied
    const reply = await terminal.launch(cwd, {}, input.prompt)
    if ('reason' in reply) return isCallRefusal(reply.reason) ? { reason: reply.reason } : unavailable
    if (reply.value.startMarker !== null) return unavailable
    if ((await choose()) !== cwd) return missing
    if (handoff && !(await handoff.recheck())) return denied
    return reply
  }
  const id = sessionIdFrom(randomUUID())!
  const lease = direct.ownership.reserve(id, 'direct')
  if (!lease) return unavailable
  let taken = false
  let started = false
  let use: Disposable | undefined
  try {
    const shellId = 'agent-' + id
    const agent = input.instanceId
    const canShare = () => started && parts.terminals.isDirectTerminal?.(id) === true
    const owner: CheckoutWriter = { kind: 'direct', label: shellId, canShare }
    const reservation = await reserveDirect(direct, root, cwd, owner, handoff)
    if ('reason' in reservation) return reservation
    use = reservation.value
    const reply = await launch()
    if ('reason' in reply) return reply
    if (!allowed()) return denied
    if (handoff) use = handoff.takeWriter(owner)
    if (!parts.terminals.startCoreDirect) return unavailable
    started = await parts.terminals.startCoreDirect(
      {
        environment: root,
        id,
        instanceId: agent,
        cwd,
        command: reply.value,
        folderUse: use,
        tab: page,
        canShow: (viewer) =>
          !viewer.isClosed() &&
          registry.environmentOf(viewer)?.path === root &&
          direct.providers.resolve(agent)?.terminal === terminal &&
          (direct.policy.attach?.(root, cwd, undefined, agent) ??
            direct.policy.allows(root, { instanceId: agent, kind: 'terminal' }, cwd)),
        taken: () => {
          taken = true
        }
      },
      lease
    )
    if (!started) return unavailable
    return { value: { shellId, agent, folder: cwd } }
  } catch {
    return unavailable
  } finally {
    if (!taken) {
      use?.dispose()
      lease.release(true)
    }
  }
}

/** Anbieter mit eigenen Gesprächen laufen über den Session-Dialog. */
function shellBackend(direct: DirectParts | undefined, input: Input) {
  const terminal = direct?.providers.resolve(input.instanceId)?.terminal
  return terminal?.strategy === 'direct' && !terminal.sessions ? terminal : undefined
}
