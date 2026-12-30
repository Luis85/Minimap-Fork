/** Die Dateien, die ein Pull Request ändert (checks/22), aus den Commits seines Branches. */
import type { GitWorkflow } from '../../../ports/git'
import type { ChangedIn } from './operations'

export const changedFilesIn =
  (git: Pick<GitWorkflow, 'changedFiles' | 'remoteTip' | 'tip'>): ChangedIn =>
  async (folder, { branch, base }) => {
    if (base === null) return undefined
    // Der zuletzt geholte Stand des Ziel-Branches; der lokale kann alt sein.
    const fetched = await git.remoteTip(folder, base)
    const from = 'value' in fetched ? fetched : await git.tip(folder, base)
    if (!('value' in from)) return undefined
    const read = await git.changedFiles(folder, from.value.trim(), branch)
    if (!('value' in read)) return undefined
    return read.value
      .filter(({ path, change }) => change !== 'deleted' && !path.startsWith('.minimap/'))
      .map(({ path }) => path)
  }
