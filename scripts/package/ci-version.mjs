// Die Version des Test-Builds und der kurze SHA für den Workflow pakete.yml
// (release-workflow/02, Entscheidung 7): `<Version aus package.json>-ci.<Laufnummer>`.
//
// `node scripts/package/ci-version.mjs <Laufnummer> <Commit-SHA> >> "$GITHUB_OUTPUT"`
// gibt `version=…` und `sha=…` aus; bei falscher Angabe Exit-Code 1.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ciOutputs } from '../lib/ci-package.mjs'

const manifest = JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'package.json'), 'utf8'))
const outputs = ciOutputs(manifest.version, process.argv[2], process.argv[3])
if ('problem' in outputs) {
  console.error(`Version: ${outputs.problem}`)
  process.exit(1)
}
process.stdout.write(outputs.text)
