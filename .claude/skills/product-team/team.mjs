#!/usr/bin/env node
/**
 * Baut ein Team aus Agenten-Sessions auf (Skill `product-team`): legt die Branches an, schreibt aus einer Teamdatei
 * und den Vorlagen je Rolle einen Auftrag und die gemeinsamen Dokumente, richtet damit den Kanal ein (Skill
 * `session-channel`) und gibt je Rolle den Startprompt aus. Braucht nur Node und git. Die Teamdatei liegt danach als
 * `kanal/kanal.json` auf dem Branch; aus ihr entsteht jeder Startprompt später noch einmal.
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const HERE = dirname(fileURLToPath(import.meta.url))
const TEMPLATES = join(HERE, 'templates')
const CHANNEL = join(HERE, '..', 'session-channel', 'channel.mjs')
const STARTS = ['hier', 'cloud', 'prompt']

const USAGE = `Aufruf: node team.mjs <befehl> [Optionen]
  vorlage                                  eine Teamdatei zum Anpassen
  pruefen    --team <json>                 prüft Teamdatei, Repository, Basis und das Recht zu pushen; ändert nichts
  einrichten --team <json>                 legt Branches, Aufträge, Dokumente und Kanal an
  erneuern   --team <json>                 übernimmt eine geänderte Teamdatei oder neuere Vorlagen
  team       --repo <url> --branch <b>     die Teamdatei eines laufenden Teams
  prompt     --repo <url> --branch <b> --rolle <r> [--json]
                                           der Startprompt; mit --json die Angaben für eine neue Cloud-Session`

/** Ein Fehler, dessen Text schon alles sagt. */
class Refusal extends Error {}
const refuse = (text) => {
  throw new Refusal(text)
}
const print = (text) => process.stdout.write(`${text}\n`)

function run(command, args, input) {
  const env = { ...process.env, GIT_TERMINAL_PROMPT: '0' }
  const result = spawnSync(command, args, { input, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (result.error) throw result.error
  return { ok: result.status === 0, out: result.stdout, err: result.stderr.trim() }
}
function git(args, input) {
  const { ok, out, err } = run('git', args, input)
  return ok ? out : refuse(`git ${args[0]}: ${err}`)
}
const template = (...path) => readFileSync(join(TEMPLATES, ...path), 'utf8')
const fill = (text, values) => text.replaceAll(/\{\{([\w-]+)\}\}/g, (_, mark) => values[mark] ?? refuse(`Unbekannte Marke ${mark}.`))
const headOf = (repo, branch) => git(['ls-remote', repo, `refs/heads/${branch}`]).split(/\s/)[0]

const TEXTS = ['thema', 'vorhaben', 'auftrag', 'repo', 'basis', 'pruefen', 'sparsam']

function checkTeam(team) {
  for (const field of TEXTS) if (typeof team[field] !== 'string' || !team[field].trim()) refuse(`In der Teamdatei fehlt „${field}“.`)
  if (!/^[a-z0-9][a-z0-9-]*$/.test(team.thema)) refuse('„thema“ wird Teil der Branches: nur a bis z, Ziffern und Striche.')
  if (!Array.isArray(team.rollen) || !Array.isArray(team.grenzen)) refuse('Die Teamdatei braucht „rollen“ und „grenzen“ als Listen.')
  const known = readdirSync(join(TEMPLATES, 'rollen')).map((name) => name.slice(0, -3))
  for (const { id, vorlage, start } of team.rollen) {
    if (!known.includes(vorlage)) refuse(`Die Rolle „${id}“ braucht eine „vorlage“: ${known.join(', ')}.`)
    if (!STARTS.includes(start)) refuse(`Die Rolle „${id}“ braucht „start“: ${STARTS.join(', ')}.`)
  }
  if (team.rollen.filter(({ start }) => start === 'hier').length !== 1) refuse('Genau eine Rolle hat „start“: „hier“, die Inbox.')
}

/** Die Teamdatei mit allem, was aus dem Thema folgt. Ein eigener `stand` ist erlaubt, etwa der Branch eines Pull Requests. */
function readTeam(file) {
  const team = JSON.parse(readFileSync(file ?? refuse('Es fehlt --team.'), 'utf8'))
  checkTeam(team)
  return { ...team, branch: `koordination/${team.thema}`, stand: team.stand ?? `stand/${team.thema}` }
}

const branchOf = ({ thema, stand }, role) => (role.leitung ? stand : `arbeit/${thema}/${role.id}`)
const linesOf = (list) => list.map((one) => `- ${one}`).join('\n')

function valuesOf(team, role) {
  const { thema, vorhaben, auftrag, repo, basis, stand, branch, pruefen, sparsam } = team
  const writes = role.schreibt
    ? `Pushen darfst du auf \`${branchOf(team, role)}\` und, nur mit dem Kanal-Befehl, auf \`${branch}\`. Vor jedem Push: ${pruefen}.`
    : `Pushen darfst du nur auf \`${branch}\`, nur mit dem Kanal-Befehl. Code und Tickets änderst du nicht.`
  return {
    ...{ thema, vorhaben, auftrag, repo, basis, stand, branch, pruefen, sparsam },
    ...{ rolle: role.id, name: role.name, arbeit: branchOf(team, role), schreiben: writes },
    leitung: team.rollen.find((one) => one.leitung).id,
    inbox: team.rollen.find(({ start }) => start === 'hier').id,
    rollen: linesOf(team.rollen.map(({ id, name, aufgabe }) => `\`${id}\`: ${name}. ${aufgabe}`)),
    dokumente: linesOf((team.dokumente ?? []).map(({ name, besitzer, zweck }) => `\`${name}\` (${besitzer}): ${zweck}`)),
    grenzen: linesOf(team.grenzen)
  }
}

/** Der ganze Auftrag einer Rolle: ihr eigener Teil im gemeinsamen Rahmen. */
function briefOf(team, role) {
  const values = valuesOf(team, role)
  return fill(template('AUFTRAG.md'), { ...values, eigenes: fill(template('rollen', `${role.vorlage}.md`), values).trim() })
}

/** Übergibt Rollen, Aufträge und Dokumente an den Kanal. */
function handToChannel(team, command) {
  const folder = mkdtempSync(join(tmpdir(), 'team-'))
  try {
    for (const part of ['auftraege', 'dokumente']) mkdirSync(join(folder, part))
    for (const role of team.rollen) writeFileSync(join(folder, 'auftraege', `${role.id}.md`), briefOf(team, role))
    const lead = team.rollen.find(({ leitung }) => leitung) ?? refuse('Genau eine Rolle trägt „leitung“: true.')
    for (const { name } of team.dokumente ?? []) {
      const text = readdirSync(join(TEMPLATES, 'dokumente')).includes(name) ? template('dokumente', name) : `# ${name.slice(0, -3)}\n`
      writeFileSync(join(folder, 'dokumente', name), fill(text, valuesOf(team, lead)))
    }
    const file = join(folder, 'team.json')
    writeFileSync(file, JSON.stringify(team))
    const target = ['--repo', team.repo, '--branch', team.branch, '--rollen', file, '--dateien', folder]
    const done = run(process.execPath, [CHANNEL, command, ...target])
    if (!done.ok) refuse(done.err)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}

/** Holt den Commit der Basis und zeigt mit einem Probe-Push, dass dieser Klon in das Repository schreiben darf. */
function check(options) {
  const team = readTeam(options.team)
  const base = headOf(team.repo, team.basis) || refuse(`Den Branch ${team.basis} gibt es in ${team.repo} nicht.`)
  git(['fetch', '-q', '--no-tags', '--no-write-fetch-head', '--refmap=', team.repo, `refs/heads/${team.basis}`])
  git(['push', '-q', '--dry-run', team.repo, `${base}:refs/heads/${team.branch}-probe`])
  return { team, base }
}

const branchesOf = (team) => [team.stand, ...team.rollen.filter((one) => one.schreibt).map((one) => branchOf(team, one))]

function report(options) {
  const { team, base } = check(options)
  print(`In Ordnung. Basis ${team.basis} ${base}\nBranches: ${[team.branch, ...new Set(branchesOf(team))].join(', ')}`)
  for (const { id, name, start } of team.rollen) print(`- ${id}: ${name} (${start})`)
}

/** Vorhandene Branches bleiben, wie sie sind: Dort kann schon Arbeit liegen. */
function addBranches({ team, base }) {
  for (const branch of new Set(branchesOf(team))) {
    if (headOf(team.repo, branch)) print(`Gibt es schon: ${branch}`)
    else {
      git(['push', '-q', team.repo, `${base}:refs/heads/${branch}`])
      print(`Angelegt: ${branch}`)
    }
  }
}

function setUp(options) {
  const found = check(options)
  const { team } = found
  // Zuerst der Kanal: Gibt es ihn schon, endet der Befehl hier, bevor er Branches anlegt.
  handToChannel(team, 'einrichten')
  addBranches(found)
  print(`Kanal eingerichtet: --repo ${team.repo} --branch ${team.branch}`)
}

function renew(options) {
  const found = check(options)
  handToChannel(found.team, 'erweitern')
  addBranches(found)
  print('Übernommen. Laufende Sessions behalten ihren alten Auftrag, bis sie den neuen Startprompt bekommen.')
}

/** Die Teamdatei auf dem Branch, dazu die Nummern der Dateien, auf die ein Startprompt zeigt. */
function runningTeam({ repo, branch }) {
  if (!repo || !branch) refuse('Es fehlen --repo und --branch.')
  const head = headOf(repo, branch) || refuse(`Den Branch ${branch} gibt es dort nicht.`)
  git(['fetch', '-q', '--no-tags', '--no-write-fetch-head', '--refmap=', repo, `refs/heads/${branch}`])
  const team = JSON.parse(git(['show', `${head}:kanal/kanal.json`]))
  const blobOf = (path) => run('git', ['rev-parse', '-q', '--verify', `${head}:kanal/${path}`]).out.trim()
  return { team, blobOf }
}

/**
 * Der Prompt zeigt auf Dateien des Branches, auf den viele schreiben können. Darum gelten sie nur, wenn sie genau das
 * sind, was dieser Skill aus der Teamdatei erzeugt.
 */
function promptOf(options) {
  const { team, blobOf } = runningTeam(options)
  checkTeam(team)
  const role = team.rollen.find(({ id }) => id === options.rolle)
  if (!role) refuse(`Unbekannte Rolle. Es gibt: ${team.rollen.map(({ id }) => id).join(', ')}`)
  const pinned = (path, text) => {
    const blob = git(['hash-object', '--stdin'], text).trim()
    return blob === blobOf(path) ? blob : refuse(`kanal/${path} weicht von den Vorlagen ab. Ansehen, dann „erneuern“.`)
  }
  const befehl = pinned('kanal.mjs', readFileSync(CHANNEL, 'utf8'))
  const brief = pinned(`auftraege/${role.id}.md`, briefOf(team, role))
  return { team, role, prompt: fill(template('START.md'), { ...valuesOf(team, role), befehl, brief }) }
}

function showPrompt(options) {
  const { team, role, prompt } = promptOf(options)
  if (!options.json) return print(prompt)
  const branch = role.schreibt ? branchOf(team, role) : team.stand
  const session = { title: `${role.name} · ${team.vorhaben}`, source_url: team.repo, source_revision: branch }
  if (role.schreibt) session.outcome_branch = branch
  print(JSON.stringify({ ...session, tags: [`team-${team.thema}`, `rolle-${role.id}`], prompt }, null, 2))
}

const COMMANDS = {
  vorlage: () => print(template('team.json')),
  pruefen: report,
  einrichten: setUp,
  erneuern: renew,
  team: (options) => print(JSON.stringify(runningTeam(options).team, null, 2)),
  prompt: showPrompt
}

function main([name, ...rest]) {
  const command = Object.hasOwn(COMMANDS, name ?? '') ? COMMANDS[name] : refuse(USAGE)
  const options = Object.fromEntries(['team', 'repo', 'branch', 'rolle'].map((one) => [one, { type: 'string' }]))
  command(parseArgs({ args: rest, options: { ...options, json: { type: 'boolean' } } }).values)
}

try {
  main(process.argv.slice(2))
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : error}\n`)
  process.exitCode = error instanceof Refusal ? 2 : 1
}
