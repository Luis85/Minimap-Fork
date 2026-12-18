// Übernimmt die offenen Issues roter Nachtläufe als Tickets (testing/105): `npm run nachtlauf:tickets`.
//
//   node scripts/nachtlauf/tickets.mjs [--repo=<besitzer/name>] [--dry-run]
// Liest per `gh` die offenen Issues mit dem Label `nachtlauf` (ohne `--repo` das Repository von `origin`), legt je
// Issue ohne Ticket eines unter `.scratch/testing/issues/` an und ergänzt vorhandene um neue Kommentare
// (scripts/lib/nachtlauf-tickets.mjs). Schreibt nur in diesen Ordner; `--dry-run` zeigt nur, was entstünde. Ein
// zweiter Aufruf ändert nichts. Text aus Kommentaren übernimmt er nur vom Workflow und von Mitarbeitenden des
// Repositorys (OWNER, MEMBER, COLLABORATOR), von anderen nur den Link.
import { execFileSync } from 'node:child_process'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { LABEL } from '../lib/nachtlauf.mjs'
import { issuesFrom, planTickets } from '../lib/nachtlauf-tickets.mjs'

const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.slice(`--${name}=`.length)
const dryRun = process.argv.includes('--dry-run')
const repo = option('repo')
const folder = resolve(import.meta.dirname, '../../.scratch/testing/issues')

const fields = 'number,url,title,body,createdAt,comments'
const args = ['issue', 'list', '--label', LABEL, '--state', 'open', '--json', fields, '--limit', '500']
const output = execFileSync('gh', [...args, ...(repo ? ['--repo', repo] : [])], { encoding: 'utf8' })
const issues = issuesFrom(JSON.parse(output))

const names = (await readdir(folder)).filter((name) => name.endsWith('.md'))
const tickets = await Promise.all(
  names.map(async (name) => ({ name, text: (await readFile(join(folder, name), 'utf8')).replace(/\r\n/g, '\n') }))
)
const actions = planTickets(issues, tickets)
console.log(
  `${issues.length} offene Issues mit dem Label ${LABEL}, ${actions.length} Änderungen${dryRun ? ' (Trockenlauf)' : ''}.`
)
for (const action of actions) {
  if (action.action === 'create') console.log(`Neues Ticket ${action.name} aus Issue #${action.issue}`)
  else console.log(`${action.name}: ${action.added} Einträge aus Issue #${action.issue}`)
  if (dryRun) console.log(action.action === 'create' ? action.text : '')
  else await writeFile(join(folder, action.name), action.text)
}
