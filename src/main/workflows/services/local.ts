import { childEntry, ROOT_ENTRY, type EntryPath } from '../../../shared/brands'
import { appendComment } from '../../../shared/workflow/markdown'
import { relativePath } from '../../../shared/workflow/paths'
import type { ServiceAction } from '../../../shared/workflows/service'
import type { EnvironmentFiles } from '../../ports/environment-files'
import type { SetupShell } from '../../ports/setup-shell'
import type { WorkflowExecution, WorkflowOutcome } from '../executor'

type ShellAction = Extract<ServiceAction, { kind: 'command' | 'script' }>
type FileAction = Extract<ServiceAction, { kind: 'ticket' | 'file' }>
export type Performed = WorkflowOutcome | { data: unknown }

export interface LocalPorts {
  files: EnvironmentFiles
  shell: SetupShell
}
const maxOutput = 65536

/** Auch ein Verweis innerhalb der Umgebung würde das freigegebene Ziel verändern. */
async function direct(
  files: EnvironmentFiles,
  input: WorkflowExecution,
  path: string,
  leaf: 'folder' | 'file' | 'missing'
) {
  const parts = path.split('/')
  let entry: EntryPath = ROOT_ENTRY
  for (const [index, name] of parts.entries()) {
    const next = childEntry(entry, name)
    if (!next) return false
    entry = next
    const kind = await files.kind(input.environment, entry, { follow: false })
    const expected = index === parts.length - 1 ? leaf : 'folder'
    if ((typeof kind === 'string' ? kind : kind.reason) !== expected) return false
  }
  return true
}

export async function writeLocal(
  { files }: LocalPorts,
  input: WorkflowExecution,
  action: FileAction
): Promise<Performed> {
  const entry = relativePath(action.target)
  const expected = action.kind === 'file' ? 'missing' : 'file'
  if (!entry || !(await direct(files, input, entry, expected))) return { kind: 'fail' }
  if (input.signal?.aborted) return { kind: 'timeout' }
  const result =
    action.kind === 'file'
      ? await files.update(input.environment, entry, () => action.text, { expect: 'absent' })
      : await files.update(input.environment, entry, (markdown) => appendComment(markdown, action.text))
  if ('reason' in result) return { kind: 'fail' }
  return { data: { path: entry } }
}

async function folder(files: EnvironmentFiles, input: WorkflowExecution, action: ShellAction) {
  const { cwd } = action
  if (!cwd) return input.environment
  if (!(await direct(files, input, cwd, 'folder'))) return undefined
  const found = await files.resolve(input.environment, cwd)
  return found.kind === 'entry' ? found.target : undefined
}

async function line(files: EnvironmentFiles, input: WorkflowExecution, action: ShellAction) {
  if (action.kind === 'command') return action.target
  const entry = action.cwd ? action.cwd + '/' + action.target : action.target
  if (!(await direct(files, input, entry, 'file'))) return undefined
  // Das Schema erlaubt bei Skripten ausschließlich relative, einfache Node-Dateinamen.
  return 'node ./' + action.target
}

/** Geheimnisse bleiben im freigegebenen Aufruf. Eingabewerte sind JSON in einer eigenen Umgebungsvariable. */
export async function launch(
  { files, shell }: LocalPorts,
  input: WorkflowExecution,
  action: ShellAction,
  inputs: string
): Promise<Performed> {
  const cwd = await folder(files, input, action)
  const command = await line(files, input, action)
  if (!cwd || !command) return { kind: 'fail' }
  if (input.signal?.aborted) return { kind: 'timeout' }
  const env: Record<string, string> = { MINIMAP_INPUTS: inputs }
  for (const [name, value] of input.secrets) env['MINIMAP_SECRET_' + name] = value
  let data = ''
  const result = await shell.run(command, {
    cwd,
    env,
    signal: input.signal,
    waitForClose: true,
    timeoutMs: action.timeoutMs,
    output(chunk) {
      if (data.length <= maxOutput) data += chunk.slice(0, maxOutput + 1 - data.length)
    }
  })
  // Nach einem Start sagt ein Fehler oder Zeitablauf nichts über schon erfolgte Wirkungen.
  if ('reason' in result) return { kind: result.reason === 'missing' ? 'fail' : 'unknown' }
  if (result.exitCode !== 0 || data.length > maxOutput) return { kind: 'unknown' }
  return { data }
}
