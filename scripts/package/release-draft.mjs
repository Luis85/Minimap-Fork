// Teil-Entwurf und Nachliefern im Workflow pakete.yml (release-workflow/07). Zwei Befehle, beide
// schreiben Zeilen für `$GITHUB_OUTPUT` und enden bei einem Problem mit Exit-Code 1:
//
// `node scripts/package/release-draft.mjs parts <Ordner> <Version> <kurzer SHA>`
//   → `present=windows,linux` und `missing=macos` (Job `sammeln`)
// `node scripts/package/release-draft.mjs plan <releases.json> <Tag> <Lauf-ID>`
//   → `mode=create` oder `mode=update` (Job `release`); releases.json ist die Ausgabe von
//   `gh api --paginate --slurp repos/<Besitzer>/<Repository>/releases`.
import { readdirSync, readFileSync } from 'node:fs'
import { draftPlan, releaseParts } from '../lib/release-draft.mjs'

const [command, path, ...rest] = process.argv.slice(2)

function parts() {
  const [version, sha] = rest
  const found = releaseParts(readdirSync(path), version, sha)
  if ('problem' in found) return found
  return { text: `present=${found.present.join(',')}\nmissing=${found.missing.join(',')}\n` }
}

function plan() {
  const [tag, runId] = rest
  // `--slurp` legt die Seiten der Liste in ein äußeres Array.
  const releases = [JSON.parse(readFileSync(path, 'utf8'))].flat(2)
  const decided = draftPlan(releases, tag, runId)
  if ('problem' in decided) return decided
  return { text: `mode=${decided.mode}\n` }
}

const commands = { parts, plan }
const result = Object.hasOwn(commands, command) ? commands[command]() : { problem: `Unbekannter Befehl: ${command}` }
if ('problem' in result) {
  // Auf stderr: stdout geht in `$GITHUB_OUTPUT`.
  console.error(`::error::${result.problem}`)
  process.exit(1)
}
process.stdout.write(result.text)
