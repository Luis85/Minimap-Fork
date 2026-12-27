/** E154: Das Profil gehört ins Projekt, das Journal und die Arbeitsdateien bleiben auf diesem Rechner. */
import { childEntry, type AbsolutePath } from '../../shared/brands'
import { agentProfileDir } from '../../shared/agent-profiles/files'
import { locateProfile } from '../agent-profiles'
import type { EnvironmentFiles } from '../ports/environment-files'

type Files = Pick<EnvironmentFiles, 'kind' | 'readText'>
export const profileIgnore = 'journal/\nwork/\n'

/** Eine fremde Regel könnte das Profil verbergen oder lokale Daten wieder freigeben. Nie eigenmächtig ersetzen. */
export async function protectsLocalData(files: Files, root: AbsolutePath, id: string) {
  const ignore = childEntry(agentProfileDir, id, '.gitignore')
  if (!ignore || (await files.kind(root, ignore, { follow: false })) !== 'file') return false
  const read = await files.readText(root, ignore, { maxBytes: 65_536 })
  if ('reason' in read) return false
  const rules = new Set(read.text.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith('#')))
  return rules.size === 2 && rules.has('journal/') && rules.has('work/')
}

/** Unmittelbar vor der Veröffentlichung darf weder eine Einzeldatei noch ein anderes Ordnerprofil da sein. */
export async function freeAddress(files: Files, root: AbsolutePath, id: string) {
  const current = await locateProfile(files, root, id)
  return 'reason' in current && current.reason === 'missing'
}
