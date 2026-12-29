/** Liest die Checkdefinitionen einer Umgebung über den Port der Dateien (checks/01) und führt nichts aus. */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { CHECK_FOLDER, readChecks, scriptsNamed, type CheckProblem, type Checks } from '../../shared/checks/definitions'
import type { EnvironmentFiles, Refused } from '../ports/environment-files'

type Files = Pick<EnvironmentFiles, 'list' | 'readText' | 'kind'>
const MAX_BYTES = 64 * 1024

const entryOf = (path: string): EntryPath | undefined => childEntry(ROOT_ENTRY, ...path.split('/'))

/** Ohne Ordner gibt es keine Checks; ein Ordner, der sich nicht lesen lässt, ist ein Grund. */
export async function readProjectChecks(files: Files, environment: AbsolutePath): Promise<Checks | Refused> {
  const folder = entryOf(CHECK_FOLDER)
  const listed = folder ? await files.list(environment, folder) : []
  if ('reason' in listed) return listed.reason === 'missing' ? { checks: [], problems: [] } : listed
  const names = listed.filter(({ name }) => /\.ya?ml$/i.test(name)).map(({ name }) => name)
  const problems: CheckProblem[] = []
  const texts: { file: string; text: string }[] = []
  await Promise.all(
    names.toSorted().map(async (file) => {
      const entry = entryOf(`${CHECK_FOLDER}/${file}`)
      const read = entry && (await files.readText(environment, entry, { maxBytes: MAX_BYTES }))
      if (read && 'text' in read) texts.push({ file, text: read.text })
      else problems.push({ file, reason: 'unreadable' })
    })
  )
  texts.sort((a, b) => a.file.localeCompare(b.file, 'en'))
  const scripts = new Set<string>()
  await Promise.all(
    scriptsNamed(texts).map(async (path) => {
      const entry = entryOf(path)
      // Einem Verweis folgt auch der Skriptschritt nicht.
      if (entry && (await files.kind(environment, entry, { follow: false })) === 'file') scripts.add(path)
    })
  )
  const read = readChecks(texts, scripts)
  return { checks: read.checks, problems: [...problems, ...read.problems] }
}
