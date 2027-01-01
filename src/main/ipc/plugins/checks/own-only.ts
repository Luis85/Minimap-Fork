/** Was an einem Pflicht-Check eines Pull Requests nur der Mensch darf (checks/20, 25): ihn löschen, lockern oder aus seiner Gruppe nehmen. */
import type { AbsolutePath } from '../../../../shared/brands'
import { checkFileOf } from '../../../../shared/checks/model'
import { readProjectChecks } from '../../../checks'
import type { EnvironmentFiles } from '../../../ports/environment-files'

type Reading = Awaited<ReturnType<typeof readProjectChecks>>
interface Own {
  name: string
  pull: string
}

const ownIn = (read: Reading, { name, pull }: Own) => {
  if ('reason' in read) return undefined
  const all = [...read.checks.map(({ check }) => check), ...read.remotes]
  return all.find((one) => one.pull === pull && one.name === name)
}

/**
 * Ob eine offene Gruppe sicher keine Pflicht ist: in jedem der Ordner, die sie kennen. Sonst nähme ein Agent ihr im eigenen
 * Branch erst die Pflicht und dann ihre Checks.
 */
function isOptional(group: string, readings: readonly Reading[]): boolean {
  const groups = readings.flatMap((read) => ('reason' in read ? [] : read.groups))
  const known = groups.filter(({ name }) => name === group)
  return known.length > 0 && known.every(({ required }) => !required)
}

/** `text` fehlt beim Löschen; `folder`: wo der Branch liegt, `environment`: der Ordner des Projekts. */
export async function onlyHumanMay(
  files: EnvironmentFiles,
  { folder, environment }: { folder: AbsolutePath; environment: AbsolutePath },
  own: Own,
  text?: string
): Promise<boolean> {
  const { pull } = own
  const read = await readProjectChecks(files, folder, { pull })
  const now = ownIn(read, own)
  if (!now) return false
  const { group, required } = now
  const kept = group !== undefined && !isOptional(group, [read, await readProjectChecks(files, environment)])
  if (!required && !kept) return false
  if (text === undefined) return true
  const file = checkFileOf(own.name)
  const next = await readProjectChecks(files, folder, { pull, draft: { file, text, pull } })
  // Was nicht gilt, wird ohnehin nicht geschrieben und bekommt seinen eigenen Grund.
  if (!('reason' in next) && next.problems.some((one) => one.pull === pull && one.file === file)) return false
  const then = ownIn(next, own)
  return (required && !then?.required) || (kept && then?.group !== group)
}
