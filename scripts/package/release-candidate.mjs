/** Release-Entwurf (release-workflow/04). validate schreibt in GITHUB_OUTPUT, prepare liefert den englischen Text. */
import { execFileSync } from 'node:child_process'
import { prepareRelease, validateRelease } from '../lib/release-candidate.mjs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const [action, value, version, sha, ...rest] = process.argv.slice(2)
try {
  if (action === 'validate' && value && version && sha === undefined)
    process.stdout.write(validateRelease(value, version, git))
  else if (action === 'prepare' && value && version && sha && !rest.length)
    process.stdout.write(
      await prepareRelease(value, version, sha, process.env.GITHUB_REPOSITORY ?? 'MichaelKayos/Minimap')
    )
  else
    throw new Error(
      'Aufruf: release-candidate.mjs validate <Commit> <Version> oder prepare <Ordner> <Version> <kurzer SHA>'
    )
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
