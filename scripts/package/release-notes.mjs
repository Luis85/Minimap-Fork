// Schreibt den festen englischen Text eines Beta-Release-Entwurfs (release-workflow/06).
// Der Job `release` in pakete.yml gibt ihn an `gh release create --notes-file`.
//
// `node scripts/package/release-notes.mjs <Version> <voller Commit-SHA> <Besitzer>/<Repository> > notes.md`
// bei falscher Angabe Exit-Code 1.
import { releaseNotes } from '../lib/release-notes.mjs'

const [version, commit, repo] = process.argv.slice(2)
const notes = releaseNotes({ version, commit, repo })
if ('problem' in notes) {
  console.error(`Text des Releases: ${notes.problem}`)
  process.exit(1)
}
process.stdout.write(notes.text)
