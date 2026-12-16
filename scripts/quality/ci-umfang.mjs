// Umfang eines Pull Requests für checks.yml (technik/237): liest die geänderten Dateien von stdin, eine je Zeile, und
// schreibt `code=…` und `abhaengigkeiten=…` für GITHUB_OUTPUT nach stdout.
//
// gh api repos/<repo>/pulls/<nr>/files --paginate --jq '.[].filename' | node scripts/quality/ci-umfang.mjs
import { readFileSync } from 'node:fs'
import { scopeOutput } from '../lib/ci-umfang.mjs'

process.stdout.write(scopeOutput(readFileSync(0, 'utf8')))
