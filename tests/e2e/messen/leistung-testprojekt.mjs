// Das große, künstliche Testprojekt der Leistungsmessung (remote-control/363): bei jedem Lauf dieselben Tickets, Pull
// Requests, Chats und Nachrichten in Nordlicht, in einem echten Repository ohne Remote.
import { execFileSync } from 'node:child_process'
import { appendFile, mkdir, utimes, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { e2eRoot } from '../support/harness.mjs'
import { project } from '../support/shared.mjs'

/** So groß ist es; steht im Ergebnis. 110 Chats hatte der Rechner, an dem 350 gemessen wurde. */
export const size = {
  Tickets: 400,
  'Pull Requests': 60,
  Chats: 110,
  'Nachrichten je Chat': 40,
  'Nachrichten im langen Chat': 4_000,
  'Arbeitende Chats unter Last': 4,
  'Neue Worktrees': 12
}
export const longChat = 'Langer Verlauf'
export const lastMessage = 'Das ist die letzte Nachricht des langen Verlaufs.'
export const firstPull = 'Arbeit 01 am Fahrplan'
export const pullText = 'Beschreibung zu Arbeit 01.'

const began = Date.UTC(2026, 10, 1, 8)
const two = (/** @type {number} */ number) => String(number).padStart(2, '0')
const idOf = (/** @type {number} */ index) => `00000000-0000-4000-9000-${String(index).padStart(12, '0')}`
const transcripts = join(e2eRoot, 'claude', 'projects', project.replace(/[^a-zA-Z0-9]/g, '-'))
const fileOf = (/** @type {number} */ index) => join(transcripts, `${idOf(index)}.jsonl`)
const sentence = 'Der Fahrplan zeigt die Abfahrten in Echtzeit und hält die letzten Haltestellen bereit. '

/** Eine Zeile eines Transkripts, abwechselnd vom Nutzer und von Claude. */
function line(
  /** @type {number} */ chat,
  /** @type {number} */ index,
  text = `Schritt ${index}. ${sentence.repeat(6)}`
) {
  const origin = { sessionId: idOf(chat), cwd: project, timestamp: new Date(began + index * 1_000).toISOString() }
  const own = index % 2 === 0
  const message = own
    ? { role: 'user', content: text }
    : { role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text }] }
  return `${JSON.stringify({ ...origin, type: own ? 'user' : 'assistant', message })}\n`
}

async function writeChats() {
  await mkdir(transcripts, { recursive: true })
  for (let chat = 0; chat < size.Chats; chat++) {
    const long = chat === 0
    const count = long ? size['Nachrichten im langen Chat'] : size['Nachrichten je Chat']
    const lines = Array.from({ length: count }, (_, index) =>
      line(chat, index, long && index === count - 1 ? lastMessage : undefined)
    )
    const title = { type: 'custom-title', sessionId: idOf(chat), customTitle: long ? longChat : `Chat ${two(chat)}` }
    await writeFile(fileOf(chat), `${lines.join('')}${JSON.stringify(title)}\n`)
    const at = new Date(began + chat * 60_000)
    await utimes(fileOf(chat), at, at)
  }
  const running = Array.from({ length: size['Arbeitende Chats unter Last'] + 1 }, (_, chat) => ({
    sessionId: idOf(chat),
    kind: 'interactive',
    status: chat === 0 ? 'idle' : 'busy',
    cwd: project,
    startedAt: began + chat * 60_000
  }))
  await writeFile(join(e2eRoot, 'agents.json'), JSON.stringify(running))
}

async function writeTickets() {
  const perArea = 20
  for (let area = 0; area < size.Tickets / perArea; area++) {
    const folder = join(project, '.scratch', `bereich-${two(area + 1)}`, 'issues')
    await mkdir(folder, { recursive: true })
    for (let ticket = 1; ticket <= perArea; ticket++) {
      const text = `# ${two(ticket)}: Aufgabe ${ticket}\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] ${sentence}\n`
      await writeFile(join(folder, `${two(ticket)}-aufgabe.md`), text)
    }
  }
}

/** Je Pull Request ein Datensatz und ein Branch; die ersten sind zuletzt geändert und stehen oben. */
async function writePulls() {
  const folder = join(project, '.minimap', 'pull-requests')
  await mkdir(folder, { recursive: true })
  const branches = []
  for (let index = 1; index <= size['Pull Requests']; index++) {
    const id = `pr-arbeit-${two(index)}-${index.toString(16).padStart(7, '0')}`
    const branch = `feature/arbeit-${two(index)}`
    const at = new Date(began - index * 3_600_000).toISOString()
    const head = [
      'schema_version: 3',
      `id: "${id}"`,
      `title: "Arbeit ${two(index)} am Fahrplan"`,
      'stage: "in-development"',
      'claim:\n  status: "open"\n  since: null',
      'collaborators: []',
      'blocked_by: []',
      `branch: "${branch}"`,
      'base: "main"',
      `updated_at: "${at}"`
    ]
    const body = `# Arbeit ${two(index)} am Fahrplan\n\nBeschreibung zu Arbeit ${two(index)}.\n\n${sentence.repeat(20)}\n`
    await writeFile(join(folder, `${id}.md`), `---\n${head.join('\n')}\n---\n\n${body}`)
    branches.push(branch)
  }
  return branches
}

/**
 * Gibt die Ausgabe ohne Zeilenende zurück.
 * @param {readonly string[]} args
 */
function git(...args) {
  const nobody = { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' }
  const date = new Date(began).toISOString()
  const own = ['-c', 'user.name=E2E', '-c', 'user.email=e2e@example.invalid', '-c', 'core.hooksPath=/dev/null']
  const output = execFileSync('git', [...own, ...args], {
    cwd: project,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, ...nobody, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date }
  })
  return output.trim()
}

/** Schreibt alles in das leere Testprofil, solange die App geschlossen ist. */
export async function writeProject() {
  await Promise.all([writeChats(), writeTickets()])
  const branches = await writePulls()
  git('init', '-q', '-b', 'main')
  git('add', '-A')
  git('commit', '-q', '-m', 'Testprojekt')
  // Ein eigener Commit je Branch: Ohne ihn gölte die Arbeit als schon in `main` und damit als erledigt.
  for (const branch of branches)
    git('branch', branch, git('commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', `Arbeit an ${branch}`))
}

/**
 * Legt für die ersten Pull Requests je einen Worktree an, alle kurz nacheinander. Jeder bringt sein eigenes Board mit allen
 * Tickets mit; so häufte sich das Lesen in 350.
 */
export function addWorktrees() {
  for (let index = 1; index <= size['Neue Worktrees']; index++)
    git('worktree', 'add', '-q', join(e2eRoot, 'worktrees', `arbeit-${two(index)}`), `feature/arbeit-${two(index)}`)
}

/** Lässt mehrere Chats arbeiten: Jeder schreibt viermal je Sekunde eine Zeile, wie Claude Code. Der Rückgabewert hält sie an. */
export function keepChatsWorking() {
  let index = size['Nachrichten je Chat']
  let writing = Promise.resolve()
  const chats = Array.from({ length: size['Arbeitende Chats unter Last'] }, (_, chat) => chat + 1)
  const timer = setInterval(() => {
    index += 1
    const next = index
    writing = writing.then(
      async () => void (await Promise.all(chats.map((chat) => appendFile(fileOf(chat), line(chat, next)))))
    )
  }, 250)
  return async () => {
    clearInterval(timer)
    await writing
  }
}
