// Umfang eines Pull Requests für checks.yml (infrastructure/23): liest die geänderten Dateien von stdin, eine je Zeile, und
// schreibt `code=…`, `abhaengigkeiten=…`, `probe=…` (Probe „Entfernen“, erweiterungen/22), `plattform=…` (Windows und macOS, testarchitektur/104) und `unit_teile=…` (Teile der
// Unit-Tests eines Entwurfs, testarchitektur/99) für GITHUB_OUTPUT nach stdout.
//
// git diff --name-only <Basis>...<Stand> | node scripts/quality/ci-umfang.mjs
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { probeOutput, scopeOutput } from '../lib/ci-umfang.mjs'
import { draftTestOutput } from '../lib/draft-tests.mjs'
import { gitIn } from '../lib/git-in.mjs'
import { codeSources } from '../lib/test-reach.mjs'

const root = resolve(import.meta.dirname, '..', '..')
const files = readFileSync(0, 'utf8')
process.stdout.write(scopeOutput(files) + probeOutput(files) + draftTestOutput(files, codeSources(gitIn(root), root)))
