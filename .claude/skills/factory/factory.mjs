#!/usr/bin/env node
// Koordiniert ein Vorhaben aus Paketen über den verwaisten Branch factory/<nr>/koordination. Nur Node und git, ohne
// GitHub-API; läuft auf einem frischen Klon. Aufrufe zeigt USAGE. Wer schreibt, tut es in einem eigenen Ordner
// `.claude/worktrees/factory-<nr>-<name>`, nie im Arbeitsbaum des Nutzers. Kein Push mit Force.
// Endet mit 1, wenn etwas nicht ging oder `stand` Befunde hat; dann ist nichts verloren, und derselbe Aufruf setzt fort.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import {
  Stop,
  commitFiles,
  contains,
  fetch,
  findPlace,
  folderOf,
  git,
  heads,
  isDirty,
  newPlace,
  newSession,
  oldFolder,
  openFolder,
  push,
  readSeen,
  rebasing,
  remoteFor,
  retry,
  sleep,
  stateAt,
  tryGit,
  writeSeen
} from './git.mjs'
import { ACTIVE, clean, isBranch, isCommit, isRepository, isWorker, setHead } from './packages.mjs'
import { prAddress, prBlock, startPrompt, table } from './texts.mjs'

const LEAD = 'leitung'
const TEMPLATES = join(import.meta.dirname, 'templates')
const USAGE = `Aufruf: node .claude/skills/factory/factory.mjs <befehl> <pr-nummer> …
  anlegen <nr> --head <branch> --repo <besitzer/name> --titel <text> [--pr-repo <besitzer/name>]
                                             legt den Koordinationsbranch an; --repo hat den Head-Branch, --pr-repo den PR
  stand   <nr> [--json]                      Pakete, was frei ist, Befunde (dann Exit 1)
  nehmen  <nr> [<nn>] --wer <name>           meldet dich an einem Paket an, ohne <nn> am ersten freien
  sichern <nr> [--wer <name>] [-m <text>]    pusht deinen Ordner und holt den neuesten Stand hinein
  prompts <nr> [--pr-text]                   Startprompt je freiem Paket, oder der Block für die PR-Beschreibung
  warten  <nr> [--wer <name>] [--hoechstens <min>]   endet, sobald sich für dich etwas ändert (Vorgabe 60)
Ohne --wer gilt „${LEAD}“. --remote <name> nur, wenn der Remote nicht eindeutig ist.`

const OPTIONS = {
  ...{ head: { type: 'string' }, repo: { type: 'string' }, 'pr-repo': { type: 'string' }, titel: { type: 'string' }, remote: { type: 'string' } },
  ...{ wer: { type: 'string', default: LEAD }, message: { type: 'string', short: 'm' }, json: { type: 'boolean' } },
  ...{ 'pr-text': { type: 'boolean' }, hoechstens: { type: 'string', default: '60' }, takt: { type: 'string', default: '60' } }
}

// Wer die Ausgabe kürzt (`| head -1`), bricht den Befehl nicht ab.
process.stdout.on('error', (error) => {
  if (error.code !== 'EPIPE') throw error
})
const say = (...lines) => void lines.flat().forEach((line) => process.stdout.write(`${line}\n`))
/** Der Trailer sagt `warten`, von wem und aus welchem Klon ein Commit ist: Git-Identität und Name können sich gleichen. */
const messageOf = (who, session, text) => `${clean(text)}\n\nFactory-Von: ${who} ${session}\n`

function state(place) {
  return stateAt(place.nr, fetch(place, [place.branch])[0])
}

/** Der Kopf der Koordination, wenn Branch und Repository darin brauchbar sind; sie gehen an Git und in Prompts. */
function checkedHead({ headOk, findings, head }) {
  if (!headOk) throw new Stop(findings.filter((one) => one.startsWith('KOORDINATION.md')).join('\n'))
  return head
}

function anlegen(nr, { head, repo, 'pr-repo': target = repo, titel, remote }) {
  if (!isRepository(repo ?? '') || !isRepository(target)) throw new Stop('--repo und --pr-repo brauchen <besitzer>/<name>')
  if (!isBranch(head ?? '')) throw new Stop('--head braucht den Head-Branch des PRs')
  if (!clean(titel ?? '')) throw new Stop('--titel fehlt')
  const place = newPlace(nr, remoteFor(repo, remote))
  const found = heads(place.remote, [place.branch, head])
  if (found.has(place.branch)) throw new Stop(`${place.branch} gibt es schon. Weiter mit \`stand ${nr}\`.`)
  if (!found.has(head)) throw new Stop(`Den Branch ${head} gibt es auf ${place.remote} nicht.`)
  if (existsSync(folderOf(nr, LEAD))) throw new Stop(oldFolder(folderOf(nr, LEAD)))
  const values = { nr, head, repo, target, titel: clean(titel).replace(/"/g, "'"), commit: found.get(head) }
  const text = (name) => readFileSync(join(TEMPLATES, name), 'utf8').replace(/\r\n/g, '\n')
  const files = {
    '.gitattributes': '* text=auto eol=lf\n# Zwei Einträge zugleich bleiben beide stehen.\nVERBESSERUNGEN.md merge=union\n',
    'KOORDINATION.md': text('KOORDINATION.md').replace(/\{\{(\w+)\}\}/g, (_all, key) => values[key]),
    'VERBESSERUNGEN.md': text('VERBESSERUNGEN.md')
  }
  const session = newSession()
  const commit = commitFiles(null, files, messageOf(LEAD, session, `Koordination: Vorhaben ${nr} angelegt`))
  const pushed = push(place, commit, place.branch)
  if (!pushed.ok) throw new Stop(`${place.branch} ließ sich nicht anlegen: ${pushed.err}`)
  const folder = openFolder(nr, LEAD, commit)
  writeSeen(nr, LEAD, session, commit)
  say(
    `Angelegt: ${place.branch} auf ${place.remote}`,
    `Ordner: ${folder}`,
    `Weiter: je Paket eine Datei pakete/<nn>-<name>.md nach ${join(TEMPLATES, 'paket.md')}, dann \`sichern ${nr}\` und \`stand ${nr}\`.`
  )
}

/**
 * Der letzte Commit je Paket-Branch, den es auf dem Remote gibt: Nummer auf `{ commit, text }`. Ohne `text` hat der
 * Branch nichts, was nicht schon im Head-Branch steht.
 */
function tipsOf(place, { head, headOk, packages }) {
  const found = heads(place.remote, [`pr-${place.nr}/*`, ...(headOk ? [head.head] : [])])
  const present = packages.filter((one) => found.has(one.branch))
  if (!present.length) return new Map()
  const base = found.has(head.head) ? [head.head] : []
  const commits = fetch(place, [...present.map((one) => one.branch), ...base])
  const text = (commit) => (base.length && contains(commits.at(-1), commit) ? '' : clean(git(['log', '-1', '--format=%h, %cr: %s', commit])))
  return new Map(present.map((one, i) => [one.nr, { commit: commits[i], text: text(commits[i]) }]))
}

/** Lieferungen, deren `commit` nicht auf dem Paket-Branch liegt; die Leitung prüfte sonst etwas anderes. */
const undelivered = (packages, tips) =>
  packages
    .filter((one) => one.status === 'geliefert' && isCommit(one.commit))
    .filter((one) => !tips.has(one.nr) || !contains(tips.get(one.nr).commit, one.commit))
    .map((one) => `${one.file}: ${one.commit} liegt nicht auf ${one.branch}`)

function stand(nr, { remote, json, wer }) {
  const place = findPlace(nr, remote)
  const now = state(place)
  const { head, packages } = now
  const tips = tipsOf(place, now)
  const findings = [...now.findings, ...undelivered(packages, tips)]
  if (findings.length) process.exitCode = 1
  if (json) {
    const list = packages.map((one) => ({ ...one, letzterCommit: tips.get(one.nr)?.commit ?? null }))
    return say(JSON.stringify({ ...head, commit: now.commit, pakete: list, befunde: findings }, null, 2))
  }
  const named = (label, test) => {
    const list = packages.filter(test)
    return list.length ? [`${label}: ${list.map((one) => `${one.nr}${one.worker ? ` (${clean(one.worker)})` : ''}`).join(', ')}`] : []
  }
  const all = packages.length > 0 && packages.every((one) => one.status === 'übernommen')
  say(
    `${head.vorhaben} (${prAddress(nr, head)}, Head ${head.head} in ${head.repository})`,
    `Stand ${now.commit.slice(0, 10)}, Ordner ${folderOf(nr, wer)} (\`sichern\` holt ihn auf diesen Stand)`,
    `Leitung zuletzt: ${clean(git(['log', '-1', '--format=%cr: %s', `--grep=^Factory-Von: ${LEAD} `, now.commit]))}`,
    '',
    packages.length ? table(now, Object.fromEntries([...tips].map(([id, tip]) => [id, tip.text || 'nichts Neues']))) : 'Noch keine Pakete.',
    '',
    named('Frei', (one) => one.frei),
    named('Wartet auf Antwort', (one) => one.status === 'wartet'),
    named('Geliefert, zu prüfen', (one) => one.status === 'geliefert'),
    all ? ['Alle Pakete sind übernommen.'] : [],
    findings.map((one) => `Befund: ${one}`)
  )
}

function freeText(packages) {
  const free = packages.filter((one) => one.frei)
  return free.length ? `Frei: ${free.map((one) => `${one.nr} ${one.titel}`).join('; ')}` : 'Gerade ist kein Paket frei.'
}

/**
 * Das Paket, das `who` bekommt; ohne Nummer erst ein eigenes angefangenes, damit ein neuer Aufruf fortsetzt. Kennt der
 * Klon den Namen nicht (`known`), kann er einer anderen Sitzung gehören: Dann setzt nur die Nummer fort.
 */
function pick({ packages, findings }, id, who, known) {
  const mine = (one) => one.worker === who && ACTIVE.includes(one.status)
  if (!id) {
    const pack = packages.find(mine) ?? packages.find((one) => one.frei)
    if (!pack) throw new Stop(freeText(packages))
    if (mine(pack) && !known)
      throw new Stop(`Unter dem Namen ${who} arbeitet schon eine Sitzung an Paket ${pack.nr}. Nimm einen anderen, etwa ${who}-2. Ist es deine und du setzt auf einem neuen Rechner fort: \`nehmen\` mit der Nummer ${pack.nr}.`)
    return { pack, mine: mine(pack) }
  }
  const pack = packages.find((one) => one.nr === id)
  if (!pack) throw new Stop(`Paket ${id} gibt es nicht. ${freeText(packages)}`)
  if (mine(pack) || pack.frei) return { pack, mine: mine(pack) }
  const reasons = findings.filter((one) => one.startsWith(pack.file))
  const why = pack.status === 'offen' ? `ist noch nicht frei, es braucht ${pack.braucht.join(', ') || 'eine Korrektur'}` : `hat schon ${clean(pack.worker) || 'jemand'} (${clean(pack.status)})`
  throw new Stop([`Paket ${id} ${why}. ${freeText(packages)}`, ...reasons].join('\n'))
}

/** Legt den Paket-Branch am Head-Branch an, wenn es ihn nicht gibt; einen vorhandenen lässt es, wie er ist. */
function openBranch(place, head, branch) {
  const exists = () => heads(place.remote, [branch]).has(branch)
  if (exists()) return
  const [commit] = fetch(place, [head])
  const { ok, err } = push(place, commit, branch)
  if (!ok && !exists()) throw new Stop(`Du bist angemeldet, aber ${branch} ließ sich nicht anlegen; bitte noch einmal aufrufen: ${err}`)
}

function nehmen(nr, { wer, remote }, id) {
  if (wer === LEAD) throw new Stop('--wer fehlt: ein Name aus Werkzeug und Rechner, etwa codex-windows')
  const place = findPlace(nr, remote)
  const seen = readSeen(nr, wer)
  const session = seen?.session ?? newSession()
  const taken = retry(place, (commit) => {
    const now = stateAt(nr, commit)
    const head = checkedHead(now)
    const { pack, mine } = pick(now, id, wer, seen !== null)
    const other = now.packages.find((one) => one !== pack && one.worker === wer && ACTIVE.includes(one.status))
    if (mine) return { value: { pack, other, head, commit, again: true } }
    const text = setHead(now.files.get(pack.file), { status: 'vergeben', worker: wer })
    const next = commitFiles(commit, { [pack.file]: text }, messageOf(wer, session, `Paket ${pack.nr}: ${wer} übernimmt`))
    const { ok, err } = push(place, next, place.branch)
    return ok ? { value: { pack, other, head, commit: next } } : { err }
  })
  const { pack, other, head, commit } = taken
  if (!taken.again || !seen) writeSeen(nr, wer, session, commit)
  openBranch(place, head.head, pack.branch)
  const folder = openFolder(nr, wer, commit)
  const local = `${place.remote}/${pack.branch}`
  say(
    `${taken.again ? 'Schon deins' : 'Angemeldet'}: Paket ${pack.nr} „${pack.titel}“ für ${wer}`,
    taken.again ? ['Nur weitermachen, wenn du es begonnen hast oder die Sitzung davor beendet ist; sonst mit einem anderen Namen aufrufen.'] : [],
    other ? [`Unter ${wer} läuft auch Paket ${other.nr}. Gehört das einer anderen Sitzung, gib dieses Paket zurück (\`status: offen\`, \`worker\` leer) und melde dich mit eigenem Namen an.`] : [],
    `Auftrag: ${join(folder, pack.file)}`,
    `Regeln: ${join(folder, 'KOORDINATION.md')} und VERBESSERUNGEN.md daneben`,
    `Branch: ${pack.branch}, Basis ${head.head}. Eigener Worktree, wenn es noch keinen gibt:`,
    `  git fetch ${place.remote} +refs/heads/${pack.branch}:refs/remotes/${local}`,
    `  git worktree add -b ${pack.branch} .claude/worktrees/${pack.branch.replace('/', '-')} ${local}`,
    `Weiter: Auftrag lesen, bauen, Stand in die Paketdatei und \`sichern ${nr} --wer ${wer} -m "…"\`.`
  )
}

/** Hält bei einem Konflikt an; der nächste Aufruf setzt fort. */
function conflict(folder) {
  const status = git(['status', '--porcelain', '-z'], { cwd: folder }).split('\0')
  const named = (codes, text) => {
    const files = status.filter((line) => codes.test(line)).map((line) => line.slice(3))
    return files.length ? [`${files.join(', ')}: ${text}`] : []
  }
  const lines = [
    `Konflikt (Ordner ${folder}), nichts ist verloren:`,
    ...named(/^(UU|AA) /, 'Oben (HEAD) steht die Fassung vom Remote, unten deine; beim `status` gilt die der Leitung.'),
    ...named(/^(D[UD]|U[DA]|AU) /, 'Eine Seite hat die Datei gelöscht oder umbenannt, die andere geändert. Liegen lassen behält sie, löschen entfernt sie.'),
    'Bereinigen, dann `sichern` noch einmal aufrufen.'
  ]
  throw new Stop(lines.join('\n'))
}

function finishRebase(folder) {
  const at = { cwd: folder }
  const changed = git(['diff', '--name-only', '--diff-filter=d', '-z', 'HEAD'], at).split('\0').filter(Boolean)
  const open = changed.filter((name) => /^(<{7}|>{7})( |\r?$)/m.test(readFileSync(join(folder, name), 'utf8')))
  if (open.length) throw new Stop(`Noch Konfliktzeichen in ${open.join(', ')} (Ordner ${folder}).`)
  git(['add', '--all'], at)
  const { ok, err } = tryGit(['-c', 'core.editor=true', 'rebase', '--continue'], at)
  if (!ok) throw rebasing(folder) ? conflict(folder) : new Stop(err)
}

function sichern(nr, { wer, message, remote }) {
  const place = findPlace(nr, remote)
  const folder = openFolder(nr, wer, fetch(place, [place.branch])[0])
  const at = { cwd: folder }
  const seen = readSeen(nr, wer)
  const session = seen?.session ?? newSession()
  if (rebasing(folder)) finishRebase(folder)
  if (isDirty(folder)) {
    git(['add', '--all'], at)
    git(['commit', '--quiet', '--file=-'], { ...at, input: messageOf(wer, session, message ?? `Koordination: ${wer}`) })
  }
  let pushed = []
  const saved = retry(place, (commit) => {
    if (contains(commit, 'HEAD', folder)) return { value: commit }
    if (!contains('HEAD', commit, folder)) {
      const { ok, err } = tryGit(['rebase', '--quiet', commit], at)
      if (!ok) throw rebasing(folder) ? conflict(folder) : new Stop(err)
    }
    pushed = git(['diff', '--name-only', '-z', commit, 'HEAD'], at).split('\0').filter(Boolean)
    const { ok, err } = push(place, 'HEAD', place.branch, folder)
    return ok ? { value: git(['rev-parse', 'HEAD'], at) } : { err }
  })
  openFolder(nr, wer, saved)
  if (!seen) writeSeen(nr, wer, session, saved)
  const now = stateAt(nr, saved)
  const foreign = now.packages.filter((one) => wer !== LEAD && pushed.includes(one.file) && one.worker !== wer)
  say(`${pushed.length ? 'Gesichert' : 'Nichts zu sichern'}: ${place.branch} steht auf ${saved.slice(0, 10)}`, `Ordner von ${wer}: ${folder}`)
  say(foreign.map((one) => `Befund: Paket ${one.nr} gehört ${clean(one.worker) || 'niemandem'}, nicht dir. Hör auf und frag deinen Nutzer.`))
  say(now.findings.map((one) => `Befund: ${one}`))
}

function prompts(nr, { remote, 'pr-text': prText }) {
  const now = state(findPlace(nr, remote))
  const head = checkedHead(now)
  if (prText) return say(prBlock(nr, now))
  const free = now.packages.filter((one) => one.frei)
  if (!free.length) return say(freeText(now.packages))
  say(free.map((pack) => `## Paket ${pack.nr}: ${pack.titel}\n\n\`\`\`\`text\n${startPrompt({ nr, head, pack })}\n\`\`\`\`\n`))
}

/**
 * Was andere seit `seen` getan haben und `who` angeht: die Leitung alles, ein Worker sein Paket, die Koordination und, wenn
 * er gerade keines baut, neu freie Pakete.
 */
function entries(nr, who, seen, now) {
  const { commit } = now
  if (!contains(commit, seen.commit)) return ['Die Koordination ist neu geschrieben, bitte ganz lesen']
  const before = stateAt(nr, seen.commit).packages
  const packages = [...now.packages, ...before]
  const idle = who !== LEAD && !now.packages.some((one) => one.worker === who && ACTIVE.includes(one.status))
  const fresh = now.packages.filter((one) => idle && one.frei && !before.some((old) => old.nr === one.nr && old.frei))
  const own = new Set(['KOORDINATION.md', ...packages.filter((one) => one.worker === who).map((one) => one.file)])
  const format = '--format=%H%x1f%s%x1f%(trailers:key=Factory-Von,valueonly,separator=%x2C)'
  const lines = git(['log', '--reverse', format, `${seen.commit}..${commit}`]).split('\n').filter(Boolean)
  const others = lines.flatMap((line) => {
    const [id, subject, by] = line.split('\x1f').map(clean)
    const [from, session] = by.split(' ')
    const files = git(['diff-tree', '--no-commit-id', '--name-only', '-r', '-z', id]).split('\0').filter(Boolean)
    if ((from === who && session === seen.session) || (who !== LEAD && !files.some((file) => own.has(file)))) return []
    const name = from === who ? `Eine andere Sitzung unter deinem Namen ${who}` : from || 'ohne Namen'
    return [`${name}: ${subject} (${files.map(clean).join(', ')})`]
  })
  return [...others, ...(fresh.length ? [freeText(fresh)] : [])]
}

/** Die Neuigkeiten für `who`. Commits auf Paket-Branches wecken nicht, die Leitung bekommt sie nur dazu. */
function news(place, who, seen) {
  const now = state(place)
  const first = ['Erster Blick auf diesem Rechner: bitte `stand`, KOORDINATION.md und die Paketdateien lesen']
  const lines = seen ? entries(place.nr, who, seen, now) : first
  const tips = lines.length && who === LEAD ? [...tipsOf(place, now)] : []
  const pushed = tips.filter(([id, { commit, text }]) => text && seen?.branches[id] !== commit)
  const branches = { ...seen?.branches, ...Object.fromEntries(pushed.map(([id, { commit }]) => [id, commit])) }
  return { commit: now.commit, branches, lines: [...lines, ...pushed.map(([id, { text }]) => `Paket ${id}, Branch: ${text}`)] }
}

function warten(nr, { wer, remote, hoechstens, takt }) {
  const [minutes, step] = [Number(hoechstens), Number(takt)]
  if (!(minutes >= 0) || !(step > 0)) throw new Stop('--hoechstens und --takt brauchen eine Zahl')
  const place = findPlace(nr, remote)
  const end = Date.now() + minutes * 60_000
  let [last, failed] = ['', null]
  for (;;) {
    failed = null
    try {
      const found = heads(place.remote, [place.branch]).get(place.branch)
      const seen = readSeen(nr, wer)
      const { commit, branches, lines } = found === last ? { lines: [] } : news(place, wer, seen)
      last = found
      if (lines.length) {
        say(`Neu für ${wer}:`, lines.map((line) => `- ${line}`))
        return writeSeen(nr, wer, seen?.session ?? newSession(), commit, branches)
      }
    } catch (error) {
      // Ein Aussetzer des Netzes beendet das Warten nicht; am Ende zählt der letzte Versuch.
      if (!(error instanceof Stop)) throw error
      failed = error
    }
    const left = end - Date.now()
    if (left <= 0) break
    sleep(Math.min(step * 1000, left))
  }
  if (failed) throw failed
  say(`Nichts Neues für ${wer} in ${minutes} min.`)
}

const COMMANDS = { anlegen, stand, nehmen, sichern, prompts, warten }

function main() {
  let parsed
  try {
    parsed = parseArgs({ options: OPTIONS, allowPositionals: true })
  } catch (error) {
    throw new Stop(`${error.message}\n${USAGE}`)
  }
  const [name, nr, id, ...rest] = parsed.positionals
  if (!Object.hasOwn(COMMANDS, name ?? '') || !/^[1-9]\d{0,8}$/.test(nr ?? '') || rest.length || (id && name !== 'nehmen')) throw new Stop(USAGE)
  if (id && !/^\d{1,2}$/.test(id)) throw new Stop('Die Paketnummer hat zwei Ziffern, etwa 03')
  if (!isWorker(parsed.values.wer)) throw new Stop('--wer erlaubt a-z, 0-9 und Bindestriche, etwa codex-windows')
  COMMANDS[name](nr, parsed.values, id?.padStart(2, '0'))
}

try {
  main()
} catch (error) {
  if (!(error instanceof Stop)) throw error
  process.stderr.write(`${error.message}\n`)
  process.exitCode = 1
}
