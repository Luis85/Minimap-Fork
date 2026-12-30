/**
 * Offene Gruppen eines Projekts (checks/25): Der Mensch legt sie am Handy an und ändert Titel und Pflicht. Die Datei steht
 * danach im Ordner des Projekts und gilt auf diesem Rechner sofort; für andere gilt sie, sobald sie im Ziel-Branch liegt.
 */
import type { AbsolutePath } from '../../../../shared/brands'
import type { ImplOf } from '../../../../shared/capabilities'
import { checkNameOf, editedGroup } from '../../../../shared/checks/edit'
import { checkFileOf, checkFolderOf, type OpenGroup } from '../../../../shared/checks/model'
import type { GroupRefusal, OpenGroupRow } from '../../../../shared/pr-checks'
import { checkFiles, readProjectChecks } from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'
import type { GitWorkflow } from '../../../ports/git'

const REFUSALS: Readonly<Record<string, GroupRefusal>> = { 'not-found': 'gone', changed: 'changed', exists: 'changed' }
const refused = (reason: string): { reason: GroupRefusal } => ({ reason: REFUSALS[reason] ?? 'failed' })

/** Die Gruppen mit dem Stand ihrer Dateien; eine, die gerade verschwindet, fehlt. */
export async function groupRows(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  groups: readonly OpenGroup[]
): Promise<OpenGroupRow[]> {
  const rows = groups.map(async ({ name, title, required }) => {
    const read = await checkFiles(files).source({ environment, name })
    return 'value' in read ? [{ name, title, required, revision: read.value.revision }] : []
  })
  return (await Promise.all(rows)).flat()
}

export function saveOpenGroup(files: EnvironmentFiles): ImplOf<'project-checks', 'main'>['saveGroup'] {
  const writer = checkFiles(files)
  return async ({ environment, group: { name, revision, title, required } }) => {
    const read = await readProjectChecks(files, environment)
    if ('reason' in read) return refused(read.reason)
    const known = [...read.checks.map(({ check }) => check), ...read.remotes, ...read.groups]
    if (known.some((one) => one.title === title && one.name !== name)) return { reason: 'exists' }
    const wanted = { title, required }
    if (name === undefined || revision === undefined) {
      const broken = read.problems.map(({ file }) => file.replace(/\.ya?ml$/i, ''))
      const taken = new Set([...known.map((one) => one.name), ...broken])
      const made = { environment, name: checkNameOf(title, taken) }
      const saved = await writer.save(made, editedGroup(undefined, wanted) ?? '', null)
      return 'reason' in saved ? refused(saved.reason) : { value: null }
    }
    // Nur eine offene Gruppe: Jeden anderen Check des Projekts ändert der Agent.
    if (!read.groups.some((one) => one.name === name)) return { reason: 'gone' }
    const now = await writer.source({ environment, name })
    if ('reason' in now) return refused(now.reason)
    if (now.value.revision !== revision) return { reason: 'changed' }
    const saved = await writer.save({ environment, name }, editedGroup(now.value.text, wanted) ?? '', revision)
    return 'reason' in saved ? refused(saved.reason) : { value: null }
  }
}

/**
 * Welche offenen Gruppen an einem Pull Request stehen: die des Ziel-Branches und die im Ordner des Projekts, die noch in
 * keinem Commit sind. Was dort schon committet ist, sagt der Ziel-Branch: Ein älterer Stand hielte sonst Gelöschtes fest.
 */
export async function groupsAt(
  { files, git }: { files: EnvironmentFiles; git: Pick<GitWorkflow, 'namesAt'> },
  environment: AbsolutePath,
  target: readonly OpenGroup[],
  commit: string | undefined
): Promise<OpenGroup[]> {
  const here = await readProjectChecks(files, environment)
  if ('reason' in here || commit === undefined) return [...target]
  const committed = await git.namesAt(environment, commit, checkFolderOf())
  if ('reason' in committed) return [...target]
  const known = new Set([...target.map(({ name }) => checkFileOf(name)), ...committed.value])
  return [...target, ...here.groups.filter(({ name }) => !known.has(checkFileOf(name)))]
}
