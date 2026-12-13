import { randomUUID } from 'node:crypto'
import type * as v from 'valibot'
import { ROOT_ENTRY, sessionIdFrom, type AbsolutePath } from '../../../shared/brands'
import type { shell } from '../../../shared/contract/shell'
import type { Page } from '../../ports/page'
import type { ProviderPolicy, ProviderRegistry, SessionOwnership } from '../../providers'
import type { ShellDependencies } from './shell'

export interface DirectParts {
  providers: Pick<ProviderRegistry, 'resolve'>
  policy: Pick<ProviderPolicy, 'allows'>
  ownership: SessionOwnership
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

/** Nur die lokale PTY bekommt eine ID. Ein späteres Öffnen bindet ausschließlich diese PTY wieder an. */
export async function startDirect(
  parts: ShellDependencies,
  page: Page,
  input: Input,
  handoff?: { cwd: AbsolutePath; permitted: () => boolean }
): Promise<Output> {
  const { direct, registry, scopeOf } = parts
  const root = !page.isDestroyed() && registry.environmentOf(page)?.path
  if (!root) return { reason: 'no-environment' }
  const scope = scopeOf(page)
  const terminal = direct?.providers.resolve(input.instanceId)?.terminal
  if (!scope.alive || !direct || terminal?.strategy !== 'direct') return unavailable
  const id = sessionIdFrom(randomUUID())!
  const lease = direct.ownership.reserve(id)
  if (!lease) return unavailable
  let started = false
  try {
    const choose = async () => {
      if (!handoff || handoff.cwd === root) return target(parts.files, root, input.folder)
      return parts.worktrees.rootsOf(root).includes(handoff.cwd) ? handoff.cwd : undefined
    }
    const cwd = await choose()
    if (!cwd) return missing
    const allowed = () =>
      (!handoff || handoff.permitted()) &&
      scope.alive &&
      !page.isDestroyed() &&
      registry.environmentOf(page)?.path === root &&
      direct.providers.resolve(input.instanceId)?.terminal === terminal &&
      direct.policy.allows(root, { instanceId: input.instanceId, kind: 'terminal' }, cwd)
    if (!allowed()) return denied
    const launch = await terminal.launch(cwd, {}, input.prompt)
    if ('reason' in launch || launch.value.startMarker !== null) return unavailable
    if ((await choose()) !== cwd) return missing
    if (!allowed()) return denied
    const use = parts.worktrees.reserveShellFolder(cwd)
    if (!use) return missing
    const shellId = 'agent-' + id
    const agent = input.instanceId
    try {
      parts.terminals.openShell(
        page,
        shellId,
        { cols: 100, rows: 30 },
        {
          cwd,
          agent,
          command: { ...launch.value, name: agent },
          takeFolderUse: () => ({
            dispose() {
              use.dispose()
              lease.release(true)
            }
          })
        }
      )
      started = true
      return { value: { shellId, agent, folder: cwd } }
    } finally {
      if (!started) use.dispose()
    }
  } catch {
    return unavailable
  } finally {
    if (!started) lease.release(true)
  }
}
