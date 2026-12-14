// Knopf und Dialog „Autopilot“ (always-on-agents/08): Der Knopf im Kopf von „Sessions“ zeigt den Zustand als
// Wort und öffnet den Dialog. „Einschalten“ wirkt sofort (Q39): Der Wächter holt das abholbare Ticket aus
// „Bereit“, und es steht im Reiter „Tickets“ unter „In Arbeit“. „Ausschalten“ speichert den Schalter, der Knopf
// sagt danach „Autopilot aus“. Aufbau wie 31-autopilot-waechter.e2e.mjs (aufgezeichnete Antworten von git, das
// Ersatzteil von claude startet einen Auftrag mit „Autopilot-Ersatz“ sofort). Zustandswort, Abschnitte und
// Entwurf prüfen die Unit-Tests unter tests/unit/renderer/src/autopilot/ und components/dialogs/.
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { host } from '../support/driver.mjs'
import { expect, find, innerText, test, e2eRoot, waitUntil } from '../support/harness.mjs'
import { project } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Dialog „Autopilot“', () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const answersFile = join(e2eRoot, 'git-antworten.json')
    const worktrees = join(e2eRoot, `${projectName}.worktrees`)
    const scratch = join(project, '.scratch')
    const minimapDir = join(project, '.minimap')
    const ticket = '.scratch/alpha/issues/02-zwei.md'
    const ticketText = `# 02: Zwei\n\n**Status:** ready-for-agent\n\n**Type:** task\n\n## Abnahmekriterien\n\n- [ ] a\n\n## Comments\n`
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

    /** Der gespeicherte Schalter des Ordners in `userData/autopilot.json`. */
    async function savedOn() {
      const text = await readFile(autopilotFile, 'utf8').catch(() => '{}')
      return JSON.parse(text)[folderKey(await realpath(project))]?.config?.on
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
      await put(
        join(minimapDir, 'templates', 'autopilot-ersatz.md'),
        '---\nname: "Autopilot-Ersatz"\nentries:\n  - auto-ticket\ndefault:\n  - auto-ticket\n---\n\nAutopilot-Ersatz für {{datei}}\n'
      )
    })

    test.afterEach(async () => {
      // Die App-Daten überleben den Fall: Ohne Aufräumen holte der Wächter in jedem späteren Fall.
      await rm(autopilotFile, { force: true })
      await rm(runsFile, { force: true })
      await writeFile(agentsFile, agents)
      await rm(answersFile, { force: true })
      await rm(worktrees, { recursive: true, force: true })
      await rm(scratch, { recursive: true, force: true })
      await rm(minimapDir, { recursive: true, force: true })
    })

    test('schaltet im Dialog ein, zeigt das Ticket in Arbeit und schaltet wieder aus', async () => {
      await writeFile(answersFile, JSON.stringify(answers()))
      await openProject()

      const button = find('button.autopilot-button')
      await expect(button).toHaveText('Autopilot aus', innerText)
      await button.click()
      const dialog = find('//dialog[@open][contains(@class, "autopilot-dialog")]')
      await expect(dialog).toBeVisible()
      await expect(find('.subtitle', dialog)).toHaveText('aus', innerText)

      // Sofort, ohne „Übernehmen“ (Q39).
      await find('//dialog[@open]//button[normalize-space(.)="Einschalten"]').click()
      await waitUntil(async () => (await savedOn()) === true)
      await expect(find('section.working', dialog)).toContainText('Zwei', innerText)
      // Die Session erscheint wie jede andere im Raster.
      await expect(find('//article[.//h2[normalize-space(.)="#02 Zwei"]]')).toBeVisible()

      await find('//dialog[@open]//button[normalize-space(.)="Ausschalten"]').click()
      await waitUntil(async () => (await savedOn()) === false)
      await expect(find('.subtitle', dialog)).toHaveText('aus', innerText)
      await find('//dialog[@open]//button[normalize-space(.)="Schließen"]').click()
      await expect(button).toHaveText('Autopilot aus', innerText)
    })
  })
})
