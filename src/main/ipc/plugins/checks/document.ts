/**
 * Das Dokument eines Checks zum Lesen (checks/24): der Text aus genau dem Commit, für den der Mensch danach entscheidet, und
 * wie er für ihn schon entschied. Aus dem Commit statt aus dem Ordner: Dort arbeitet vielleicht gerade ein Agent weiter.
 */
import type { ImplOf } from '../../../../shared/capabilities'
import { hasResult, shortVersion } from '../../../../shared/checks/measurements'
import { MAX_DOCUMENT } from '../../../../shared/pr-checks'
import { splitMarkdown } from '../../../../shared/workflow/markdown'
import { readProjectChecks, type Measurements } from '../../../checks'
import type { GitWorkflow } from '../../../ports/git'
import { versionOf } from './ask-workflows'
import { pullPlace, type PullPlaces } from './folder'

interface Parts extends PullPlaces {
  measurements: Pick<Measurements, 'read'>
  git: Pick<GitWorkflow, 'textAt'>
}

export function checkDocument(parts: Parts): ImplOf<'project-checks', 'main'>['document'] {
  const { files, git, measurements } = parts
  return async ({ environment, name, pull, commit }) => {
    const folder = pull === undefined ? environment : (await pullPlace(parts, environment, pull))?.folder
    if (!folder) return { reason: 'gone' }
    const read = await readProjectChecks(files, folder, { pull })
    if ('reason' in read) return { reason: 'unavailable' }
    const one = read.checks.find(({ check }) => check.name === name && check.pull === pull)
    if (!one || !('document' in one.check)) return { reason: 'gone' }
    const { title, document: path } = one.check
    const found = await git.textAt(environment, commit, path)
    if (!('value' in found) || found.value === undefined) return { reason: 'missing' }
    if (found.value.length > MAX_DOCUMENT) return { reason: 'large' }
    const version = shortVersion(one.definition.version)
    const last = ((await measurements.read(environment))?.runs ?? [])
      .filter((run) => run.check === name && run.commit === commit && run.version === version && hasResult(run))
      .toSorted((a, b) => b.startedAt - a.startedAt)[0]
    return {
      value: {
        ...{ title, path, text: splitMarkdown(found.value).body, version: versionOf(one).version },
        ...(last && { decided: { passed: last.state === 'passed', at: last.startedAt } })
      }
    }
  }
}
