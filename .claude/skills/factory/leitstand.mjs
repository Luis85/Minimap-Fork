// Der Leitstand der Factory: rechnet aus den Laufdateien der Fachbereiche, wo das Vorhaben steht. Schreibt nichts nach Git.
// node .claude/skills/factory/leitstand.mjs <lauf.json> [--html <datei>] [--json] [--ohne-git]
// lauf.json gehört dem Art-Director. Jeder Fachbereich schreibt nur seine eigene Datei auf seinem eigenen Branch
// (Aufbau: run-files.md); der Befehl liest sie mit `git show`. Vorher `git fetch`. Exit 1, wenn eine Datei fehlt oder nicht passt.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { STAGES, toHtml } from './leitstand-page.mjs'

const RELEASES = { product: 'Produkt', ux: 'UX', architecture: 'Architektur' }
const HOUR = 3_600_000

const list = (value) => (Array.isArray(value) ? value.filter((one) => one && typeof one === 'object') : [])
const texts = (value) => (Array.isArray(value) ? value.filter((one) => typeof one === 'string') : [])
/** Ohne Stufe hat das Review den Befund noch nicht eingetragen; bis dahin kennt ihn nur, wer ihn behebt. */
const severe = ({ severity }) => severity === 'P0' || severity === 'P1'
const sameCommit = (a, b) => !!a && !!b && (a.startsWith(b) || b.startsWith(a))

/** Alle Angaben zu einer Kennung aus allen Dateien; jede Datei liefert nur ihren Teil. */
function merged(files, key) {
  const byId = new Map()
  for (const file of files)
    for (const { id, ...part } of list(file[key]))
      if (typeof id === 'string') byId.set(id, { ...byId.get(id), ...part, id })
  return [...byId.values()]
}

/** Die Befunde aller Dateien. Führt ein Fachbereich den Befund, schließt nur er ihn, nicht `lauf.json`. */
function findingsOf(run, files) {
  const theirs = new Set(files.flatMap((file) => list(file.findings).map(({ id }) => id)))
  const own = list(run.findings).map(({ state, ...rest }) => (state === 'erledigt' && theirs.has(rest.id) ? rest : { state, ...rest }))
  return merged([{ findings: own }, ...files], 'findings')
}

/** Die Stufe rechnet sich aus Belegen; ein Urteil gilt nur für den Commit, zu dem es gefällt wurde. */
function stageOf(pack, blocked) {
  if (!pack.commit) return pack.started ? 'im Bau' : 'geplant'
  const checked = pack.review?.verdict === 'frei' && sameCommit(pack.review.commit, pack.commit) && !blocked
  if (!checked) return 'gebaut'
  const released = Object.keys(RELEASES).every(
    (who) => pack.release?.[who] === 'frei' && sameCommit(pack.release.commit, pack.commit)
  )
  if (!released) return 'geprüft'
  return sameCommit(pack.delivered, pack.commit) ? 'übertragen' : 'freigegeben'
}

/** Was das Paket aufhält, als Satz für den Nutzer; leer, wenn nichts. */
function holdOf(pack, blocking) {
  if (blocking.length) return blocking.map((f) => `${f.title ?? f.id} (${f.severity}, ${f.owner ?? 'niemand'})`).join('; ')
  if (pack.review && pack.commit && !sameCommit(pack.review.commit, pack.commit)) return 'neuer Stand, Prüfung steht aus'
  if (pack.review?.verdict === 'hält') return 'die Prüfung hält es auf'
  if (pack.release && pack.commit && !sameCommit(pack.release.commit, pack.commit)) return 'neuer Stand, Freigabe steht aus'
  const no = Object.entries(RELEASES).filter(([who]) => pack.release?.[who] === 'nicht frei')
  return no.length ? `ohne Freigabe: ${no.map(([, word]) => word).join(', ')}` : ''
}

function warningsOf({ run, departments, findings, packages, clashes, now, git }) {
  const known = new Set(departments.map(({ id }) => id))
  const open = findings.filter((f) => f.state !== 'erledigt')
  const waiting = packages.filter((p) => p.stage === 'gebaut' && !(p.review?.verdict && sameCommit(p.review.commit, p.commit))).length
  return [
    ...departments.filter((d) => d.problem).map((d) => `${d.title}: ${d.problem}`),
    ...departments
      .filter((d) => !d.problem && d.state !== 'fertig' && now - Date.parse(d.updated) > (run.staleHours ?? 2) * HOUR)
      .map((d) => `${d.title}: seit ${Math.floor((now - Date.parse(d.updated)) / HOUR)} Stunden kein neuer Stand`),
    ...(Date.parse(run.summary?.updated) >= now - (run.staleHours ?? 2) * HOUR ? [] : ['Die Kurzfassung ist älter als erlaubt oder fehlt']),
    ...clashes.map((id) => `Die Kennung ${id} steht für zwei verschiedene Fragen; beide sind zu sehen`),
    ...open.filter((f) => f.severity && !/^P[0-3]$/u.test(f.severity)).map((f) => `Befund ${f.id} hat eine unbekannte Stufe: ${f.severity}`),
    ...open.filter((f) => f.severity && !known.has(f.owner)).map((f) => `Befund ${f.id} hat keinen zuständigen Fachbereich`),
    ...open
      .filter((f) => severe(f) && !packages.some((p) => p.id === f.package))
      .map((f) => `Schwerer Befund ohne bekanntes Paket: ${f.title ?? f.id} (${f.severity})`),
    ...(waiting > (run.maxUnreviewed ?? 4) ? [`${waiting} gebaute Pakete warten auf Prüfung: erst prüfen und beheben, dann neu beginnen`] : []),
    ...(git.behind ? [`${git.behind} neue Commits in main fehlen im Stand`] : [])
  ]
}

const count = (value) => (Number.isInteger(value) && value > 0 ? value : 0)

/** Der Fortschritt des ganzen Vorhabens in Tickets, je Strang und Meilenstein; belegt zählt auch als gebaut. */
function progressOf(run) {
  const strands = list(run.strands).map((strand) => {
    const milestones = list(strand.milestones).map(({ total, built, proven, delivered, ...rest }) => {
      const all = count(total)
      const done = [built, proven, delivered].map((value) => Math.min(count(value), all))
      return { ...rest, total: all, built: Math.max(...done), proven: Math.max(done[1], done[2]), delivered: done[2] }
    })
    return { ...strand, metrics: { ...strand.metrics, areas: list(strand.metrics?.areas) }, milestones, ...sums(milestones) }
  })
  return { strands, ...sums(strands) }
}
const sums = (parts) =>
  Object.fromEntries(['total', 'built', 'proven', 'delivered'].map((key) => [key, parts.reduce((sum, part) => sum + part[key], 0)]))

/** Ein Wort für den Zustand: Wartet etwas nur auf den Nutzer, geht das vor. */
function statusOf(questions, findings) {
  if (questions.some((q) => q.blocks)) return 'Braucht dich'
  return findings.some((f) => f.state !== 'erledigt' && f.severity === 'P0') ? 'Hakt' : 'Läuft'
}

/** Eine Kennung für die Antwort in der Datenbank der Seite. */
const questionId = ({ id, text }) => String(id ?? text ?? '').toLowerCase().replace(/[^a-z0-9]+/gu, '-').slice(0, 60) || 'frage'

/**
 * Die offenen Fragen aus allen Dateien. Dieselbe Frage steht einmal da, in der Fassung des Art-Directors; formuliert er um,
 * steht der Text des Fachbereichs in `asks`. Was eine Fassung unter `blocks` nennt, gilt für beide. Eine andere Frage unter
 * derselben Kennung verschwindet nie: Sie bekommt eine eigene und wird gemeldet.
 */
function questionsOf(run, files) {
  const byId = new Map()
  const clashes = new Set()
  for (const file of [run, ...files])
    for (const q of list(file.questions)) {
      const id = questionId(q)
      const same = byId.get(id)
      if (!same) byId.set(id, { ...q, id, from: file.title ?? 'Art-Director' })
      else if (same.text === q.text || (same.asks && same.asks === q.text)) {
        same.blocks ??= q.blocks
        same.answer ??= q.answer
      } else if (!q.answer) {
        clashes.add(id)
        const own = questionId({ id: `${id}-${file.id ?? byId.size}-${byId.size}` })
        byId.set(own, { ...q, id: own, from: file.title ?? 'Art-Director' })
      }
    }
  return { questions: [...byId.values()].filter(({ answer }) => !answer), clashes: [...clashes] }
}

/** Der ganze Stand aus den gelesenen Dateien. `departments`: je Fachbereich seine Datei oder ein `problem`. */
export function overview(run, departments, { now = Date.now(), git = {} } = {}) {
  const files = departments.filter((d) => !d.problem)
  const findings = findingsOf(run, files)
  const packages = merged([run, ...files], 'packages').map((pack) => {
    const blocking = findings.filter((f) => f.package === pack.id && f.state !== 'erledigt' && severe(f))
    return { ...pack, stage: stageOf(pack, blocking.length > 0), hold: holdOf(pack, blocking) }
  })
  const { questions, clashes } = questionsOf(run, files)
  const counts = Object.fromEntries(STAGES.map((stage) => [stage, packages.filter((p) => p.stage === stage).length]))
  return {
    title: run.title,
    goal: run.goal,
    summary: {
      headline: run.summary?.headline ?? run.goal ?? run.title,
      where: texts(run.summary?.where),
      stuck: texts(run.summary?.stuck),
      status: statusOf(questions, findings)
    },
    progress: progressOf(run),
    cost: run.cost,
    recent: texts(run.recent),
    updated: new Date(now).toISOString(),
    counts,
    packages,
    questions,
    departments,
    findings: findings.filter((f) => f.state !== 'erledigt'),
    warnings: warningsOf({ run, departments, findings, packages, clashes, now, git })
  }
}

const line = (text) => String(text ?? '').replace(/\s+/gu, ' ').trim()

export function toText(state) {
  const rows = (items, empty, write) => (items.length ? items.map((one) => `- ${write(one)}`) : [empty])
  return [
    `# ${line(state.title)}`,
    `${line(state.summary.status)}. ${line(state.summary.headline)}`,
    ...(state.progress.total ? [`${state.progress.built} von ${state.progress.total} Tickets gebaut, ${state.progress.proven} belegt, ${state.progress.delivered} im Hauptprojekt`] : []),
    ...(state.summary.stuck.length ? ['', '## Wo es hakt', ...state.summary.stuck.map((one) => `- ${line(one)}`)] : []),
    '',
    `${state.packages.length} Pakete: ${STAGES.map((s) => `${state.counts[s]} ${s}`).join(' · ')}`,
    '',
    '## Wartet auf dich',
    ...rows(state.questions, 'Nichts.', (q) => `${line(q.text)}${q.recommendation ? ` Empfehlung: ${line(q.recommendation)}` : ''}${q.blocks ? ` Hält auf: ${line(q.blocks)}` : ''}`),
    '',
    '## Pakete',
    ...rows(state.packages, 'Noch keine.', (p) => `${line(p.title ?? p.id)}: ${p.stage}${p.hold ? `. Hält: ${line(p.hold)}` : ''}`),
    '',
    '## Fachbereiche',
    ...rows(state.departments, 'Keine.', (d) => `${line(d.title)}: ${d.problem ? line(d.problem) : `${line(d.state)}, ${line(d.doing)}`}`),
    ...(state.warnings.length ? ['', '## Auffällig', ...state.warnings.map((w) => `- ${line(w)}`)] : [])
  ].join('\n')
}

/** Eine Laufdatei prüfen: Sie kommt von einem anderen Rechner. Ohne `branch` stehen ihre Angaben in `lauf.json` selbst. */
export function readDepartment({ id, title, branch, file, ...own }, show) {
  const base = { id, title: title ?? id }
  if (!branch) return Number.isNaN(Date.parse(own.updated)) ? { ...base, problem: 'ohne Branch und ohne Stand' } : { ...own, ...base }
  let text
  try {
    text = show(branch, file)
  } catch {
    return { ...base, problem: `keine Laufdatei auf ${branch}` }
  }
  try {
    const data = JSON.parse(text)
    if (!data || typeof data !== 'object' || Number.isNaN(Date.parse(data.updated))) throw new Error('updated')
    return { ...data, ...base }
  } catch {
    return { ...base, problem: `Laufdatei auf ${branch} ist nicht lesbar` }
  }
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 2 ** 24 })
/** Ein Branchname aus einer Datei darf keine Option von Git werden. */
const show = (branch, file) => {
  if (!/^[\w][\w./-]*$/u.test(branch) || !/^[\w.][\w./-]*$/u.test(file)) throw new Error('Name')
  return git('show', `${branch}:${file}`)
}

function behindMain({ stand, main }) {
  if (![stand, main].every((ref) => /^[\w][\w./-]*$/u.test(ref ?? ''))) return 0
  try {
    return Number(git('rev-list', '--count', `${stand}..${main}`))
  } catch {
    return 0
  }
}

function command(argv) {
  const [file] = argv
  const target = argv.includes('--html') ? argv[argv.indexOf('--html') + 1] : undefined
  if (!file || file.startsWith('--') || (argv.includes('--html') && !target)) {
    console.error('Aufruf: node leitstand.mjs <lauf.json> [--html <datei>] [--json] [--ohne-git]')
    return 2
  }
  const run = JSON.parse(readFileSync(file, 'utf8'))
  const departments = list(run.departments).map((one) => readDepartment(one, show))
  const state = overview(run, departments, { git: argv.includes('--ohne-git') ? {} : { behind: behindMain(run) } })
  if (target) writeFileSync(target, toHtml(state))
  console.log(argv.includes('--json') ? JSON.stringify(state, null, 2) : toText(state))
  return departments.some((d) => d.problem) ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = command(process.argv.slice(2))
