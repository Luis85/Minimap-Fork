// Der Wächter (always-on-agents/04): Ist der Autopilot für den Ordner eingeschaltet (lokal in
// `userData/autopilot.json`, Q4, Q10), holt der Wächter beim Öffnen das abholbare Ticket aus „Bereit“ ohne
// Klick: Worktree, `claude --bg` mit der Vorlage des Einstiegs `auto-ticket`, `stage` und `sessions:` in der
// Kopie im Worktree. Mit aufgezeichneten Antworten von git (`git-antworten.json`) und dem Ersatzteil von
// claude (tests/fakes/platform.ts: Ein Auftrag mit „Autopilot-Ersatz“ startet sofort). Die Regeln prüfen
// tests/unit/shared/autopilot/watch.test.ts und tests/unit/main/autopilot/watcher.test.ts; hier nur der Weg
// vom Öffnen des Ordners bis zur Kachel im Raster.
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { host } from '../support/driver.mjs'
import { expect, find, test, e2eRoot, waitUntil } from '../support/harness.mjs'
import { project } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Wächter des Autopilots', () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const answersFile = join(e2eRoot, 'git-antworten.json')
    const worktrees = join(e2eRoot, `${projectName}.worktrees`)
    const worktree = join(worktrees, 'alpha-02')
    const scratch = join(project, '.scratch')
    const minimapDir = join(project, '.minimap')
    const ticket = '.scratch/alpha/issues/02-zwei.md'
    const ticketText = `# 02: Zwei\n\n**Status:** ready-for-agent\n\n**Type:** task\n\n## Abnahmekriterien\n\n- [ ] a\n\n## Comments\n`
    const sessionId = '00000000-0000-4000-8000-000000000030'
    /** Wie Git Ordner nennt: unter Windows mit `/`. */
    const gitPath = (path) => path.replaceAll('\\', '/')
    /** Der Schlüssel des Ordners in den App-Daten (`folderKey`): unter Windows mit `/` und klein. */
    const folderKey = (path) => (process.platform === 'win32' ? gitPath(path).toLowerCase() : path)
    let agents
    let autopilotFile
    let runsFile

    /** Ein Repo ohne Worktrees; das Ticket ist nicht committet, darum kopiert Minimap es in den neuen Worktree. */
    const answers = () => [
      { args: ['--version'], stdout: 'git version 2.48.1\n' },
      { args: ['rev-parse', '--verify', '--quiet', 'HEAD'], cwd: project, stdout: `${'d'.repeat(40)}\n` },
      { args: ['symbolic-ref', '--quiet', '--short', 'HEAD'], cwd: project, stdout: 'main\n' },
      { args: ['for-each-ref', '--format=%(refname)', 'refs/heads'], cwd: project, stdout: 'refs/heads/main\n' },
      {
        args: ['-c', 'core.longpaths=true', 'worktree', 'list', '--porcelain'],
        cwd: project,
        stdout: `worktree ${gitPath(project)}\nHEAD ${'d'.repeat(40)}\nbranch refs/heads/main\n\n`
      },
      {
        args: ['-c', 'core.longpaths=true', 'worktree', 'add', '--no-track', '--lock', '-b', '*', '--', '*', 'main'],
        cwd: project,
        stdout: '',
        addsWorktree: true
      },
      {
        args: ['--no-optional-locks', '--no-replace-objects', 'status', '--porcelain=v2', '--branch', '-z'],
        stdout: `# branch.oid ${'d'.repeat(40)}\0# branch.head main\0? ${ticket}\0`
      },
      { args: ['rev-list', '--count', '*', '--'], cwd: project, stdout: '0\n' }
    ]

    async function put(path, text) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, text)
    }

    test.beforeAll(async () => {
      agents = await readFile(agentsFile, 'utf8')
      autopilotFile = join(await host.paths.userData(), 'autopilot.json')
      runsFile = join(await host.paths.userData(), 'autopilot-runs.json')
    })

    test.beforeEach(async () => {
      await rm(scratch, { recursive: true, force: true })
      await rm(minimapDir, { recursive: true, force: true })
      await put(join(scratch, 'alpha', 'spec.md'), '# Alpha\n')
      await put(join(project, ticket), ticketText)
      // Die Vorlage für `auto-ticket`: Ihr Auftrag lässt das Ersatzteil von claude sofort starten.
      await put(
        join(minimapDir, 'templates', 'autopilot-ersatz.md'),
        '---\nname: "Autopilot-Ersatz"\nentries:\n  - auto-ticket\ndefault:\n  - auto-ticket\n---\n\nAutopilot-Ersatz für {{datei}}\n'
      )
    })

    test.afterEach(async () => {
      // Die App-Daten überleben den Fall: Ohne den Eintrag holte der Wächter in jedem späteren Fall.
      await rm(autopilotFile, { force: true })
      await rm(runsFile, { force: true })
      await writeFile(agentsFile, agents)
      await rm(answersFile, { force: true })
      await rm(worktrees, { recursive: true, force: true })
      await rm(scratch, { recursive: true, force: true })
      await rm(minimapDir, { recursive: true, force: true })
    })

    test('holt beim Öffnen das Ticket aus „Bereit“ ohne Klick und startet es im neuen Worktree', async () => {
      await writeFile(answersFile, JSON.stringify(answers()))
      const config = {
        trigger: 'ready',
        scope: { kind: 'all' },
        on: true,
        concurrency: 1,
        templates: { 'auto-ticket': 'autopilot-ersatz' }
      }
      await writeFile(autopilotFile, JSON.stringify({ [folderKey(await realpath(project))]: { config } }))

      await openProject()

      // Die Session erscheint wie jede andere im Raster, mit dem Namen des Ticket-Starts und ihrem Worktree.
      const tile = find('//article[.//h2[normalize-space(.)="#02 Zwei"]]')
      await expect(tile).toBeVisible()
      await expect(find('.facts .worktree-name', tile)).toHaveText('alpha-02')
      // `stage` und `sessions:` schreibt der Start erst, nachdem die Session lief.
      const copy = await waitUntil(async () => {
        const text = await readFile(join(worktree, ticket), 'utf8')
        return text.includes(sessionId) && text
      })
      expect(copy).toMatch(/^stage: build$/m)
      expect(copy).toContain(sessionId)
      // Der Hauptordner bleibt, wie er war (Q12).
      expect(await readFile(join(project, ticket), 'utf8')).toBe(ticketText)
      // Der Verlauf hält den Lauf fest (always-on-agents/07).
      const key = folderKey(await realpath(project))
      const runs = await waitUntil(async () => {
        const text = await readFile(runsFile, 'utf8').catch(() => '{}')
        return JSON.parse(text)[key]
      })
      expect(runs).toEqual([expect.objectContaining({ ticket, sessionId, result: 'running' })])
    })
  })
})
