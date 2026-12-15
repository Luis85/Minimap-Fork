import * as v from 'valibot'
import { childEntry, type AbsolutePath } from '../../shared/brands'
import {
  personaProfile,
  type PersonaList,
  type PersonaProfile,
  type PersonaSave,
  type PersonaItem
} from '../../shared/contract/personas'
import type { EnvironmentFiles } from '../ports/environment-files'
import { STUDIO_FOLDER } from './read'

const folder = childEntry(STUDIO_FOLDER, 'personas')
const stored = v.pipe(v.string(), v.parseJson(), v.strictObject({ schema: v.literal(1), ...personaProfile.entries }))

function parseProfile(text: string, name: string): PersonaProfile | undefined {
  const result = v.safeParse(stored, text)
  if (!result.success || result.output.id + '.json' !== name) return undefined
  const { id, name: display, role, goal, conditions } = result.output
  return { id, name: display, role, goal, conditions }
}

export async function listPersonas(files: EnvironmentFiles, environment: AbsolutePath): Promise<PersonaList> {
  const entries = await files.list(environment, folder)
  if ('reason' in entries) return entries.reason === 'missing' ? { items: [], problems: [] } : entries
  const items: PersonaItem[] = []
  const problems: string[] = []
  const names = entries
    .filter((e) => e.kind === 'file' && e.name.endsWith('.json'))
    .map((e) => e.name)
    .sort()
  for (const name of names) {
    const entry = childEntry(folder, name)
    if (!entry) {
      problems.push(name)
      continue
    }
    const read = await files.readText(environment, entry, { maxBytes: 131072 })
    if (!('reason' in read)) {
      const profile = parseProfile(read.text, name)
      if (profile) {
        items.push({ profile, version: read.version })
        continue
      }
    }
    problems.push(name)
  }
  return { items, problems }
}

export async function savePersona(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  profile: PersonaProfile,
  version: string | null
): Promise<PersonaSave> {
  if (!v.is(personaProfile, profile)) return { reason: 'failed' }
  const name = profile.id + '.json'
  const entry = childEntry(folder, name)
  if (!entry) return { reason: 'failed' }
  const text = JSON.stringify({ schema: 1, ...profile }, null, 2) + '\n'
  if (version === null) {
    const made = await files.makeFolder(environment, folder, { parents: true })
    if (typeof made === 'object') return made
    const created = await files.createExclusive(environment, entry, text)
    return 'reason' in created ? created : { profile, version: created.version }
  }
  // Auch bei passender Prüfsumme keine fremde oder neuere Datei umschreiben.
  const changed = await files.update(environment, entry, (old) => (parseProfile(old, name) ? text : undefined), {
    expect: { version }
  })
  if ('reason' in changed) return changed
  if (changed.text !== text) return { reason: 'changed' }
  return { profile, version: changed.version }
}
