// Start ohne Klick (always-on-agents/03): Der Hauptprozess legt den Worktree des Tickets an, startet
// `claude --bg` mit der Vorlage des Einstiegs `auto-ticket` und schreibt `stage` und `sessions:` in die
// Kopie des Tickets im Worktree, nie in den Hauptordner. Ausgelöst über den Treiber (`host.autopilot`),
// bis der Wächter (always-on-agents/04) es tut. Mit aufgezeichneten Antworten von git
// (`git-antworten.json`) und dem Ersatzteil von claude (tests/fakes/platform.ts: Ein Auftrag mit
// „Autopilot-Ersatz“ startet sofort). Die Regeln prüfen tests/unit/main/autopilot/start-ticket.test.ts
// und tests/unit/shared/autopilot/unattended-start.test.ts; hier nur der Weg durch Hauptprozess und Raster.
import { mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { host } from '../support/driver.mjs'
import { expect, find, findAll, test, e2eRoot, inPage, page, waitUntil } from '../support/harness.mjs'
import { project, environmentReady } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

nordlicht(({ openProject, startPage }) => {
  test.describe('Start ohne Klick', () => {
    const agentsFile = join(e2eRoot, 'agents.json')
    const answersFile = join(e2eRoot, 'git-antworten.json')
    const worktrees = join(e2eRoot, `${projectName}.worktrees`)
    const worktree = join(worktrees, 'alpha-02')
    const other = join(worktrees, 'unabhängig')
    const scratch = join(project, '.scratch')
    const minimapDir = join(project, '.minimap')
    const ticket = '.scratch/alpha/issues/02-zwei.md'
    const otherTicket = '.scratch/alpha/issues/03-drei.md'
    const ticketText = `# 02: Zwei\n\n**Status:** ready-for-agent\n\n**Type:** task\n\n## Abnahmekriterien\n\n- [ ] a\n\n## Comments\n`
    const sessionId = '00000000-0000-4000-8000-000000000030'
    /** Wie Git Ordner nennt: unter Windows mit `/`. */
    const gitPath = (path) => path.replaceAll('\\', '/')
    let agents

    // Erst wenn die noch eingehängte Kopie tatsächlich frei ist, darf der Test
    // sie entfernen. Ohne Git-Eintrag fällt sie aus der Umgebungsliste heraus.
    async function occupancy(path, busy) {
      await waitUntil(
        async () =>
          inPage(
            async ({ path, busy }) => {
              const reply = await window.minimap.native.folders()
              return reply.value?.some((item) => item.path === path && item.busy === busy)
            },
            { path, busy }
          ),
        { timeoutMsg: `Belegung von ${path} wurde nicht ${busy}` }
      )
    }

    async function finish(...paths) {
      await writeFile(agentsFile, agents)
      await page().reload()
      await expect(find(environmentReady)).toBeVisible()
      for (const path of paths) await occupancy(path, false)
    }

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
    })

    const occupied = new Set([worktree])
    test.beforeEach(async () => {
      occupied.delete(other)
      // Die Fälle verwenden dieselbe Session-ID und Arbeitskopie. Vor dem Neuerstellen
      // erst das bisherige Fenster mit seinen Terminalreservierungen schließen.
      await startPage()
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
      try {
        if (test.info().status === 'passed') await finish(...occupied)
      } finally {
        await Promise.all([
          writeFile(agentsFile, agents),
          rm(answersFile, { force: true }),
          rm(worktrees, { recursive: true, force: true }),
          rm(scratch, { recursive: true, force: true }),
          rm(minimapDir, { recursive: true, force: true })
        ])
      }
    })

    test('startet ein Ticket ohne Klick im neuen Worktree und schreibt stage und sessions: nur in dessen Kopie', async () => {
      await writeFile(answersFile, JSON.stringify(answers()))
      await openProject()

      const result = await host.autopilot.start(await realpath(project), ticket, {
        templates: { 'auto-ticket': 'autopilot-ersatz' }
      })

      expect(result).toMatchObject({ sessionId })
      expect(result).not.toHaveProperty('reason')
      expect('worktree' in result && gitPath(result.worktree ?? '')).toMatch(/alpha-02$/)
      const copy = await readFile(join(worktree, ticket), 'utf8')
      expect(copy).toMatch(/^stage: build$/m)
      expect(copy).toContain(sessionId)
      // Der Hauptordner bleibt, wie er war (Q12).
      expect(await readFile(join(project, ticket), 'utf8')).toBe(ticketText)

      // Die Session erscheint wie jede andere im Raster (das Fenster zeigt es schon), mit dem Namen des
      // Ticket-Starts und ihrem Worktree.
      const tile = find('//article[.//h2[normalize-space(.)="#02 Zwei"]]')
      await expect(tile).toBeVisible()
      await expect(find('.facts .worktree-name', tile)).toHaveText('alpha-02')
    })

    test('automatisch gestartete Session im Raster: die Herkunft trägt „automatisch“ (always-on-agents/06)', async () => {
      await writeFile(answersFile, JSON.stringify(answers()))
      await openProject()

      const result = await host.autopilot.start(await realpath(project), ticket, {
        templates: { 'auto-ticket': 'autopilot-ersatz' }
      })
      expect(result).toMatchObject({ sessionId })

      // Das Zeichen kommt mit der nächsten Meldung der Liste, nach dem Start: `toContainText` wartet darauf.
      // Nur das Wort: Welche Herkunft das Ersatzteil von claude meldet, prüft dieser Fall nicht.
      const tile = find('//article[.//h2[normalize-space(.)="#02 Zwei"]]')
      await expect(tile).toBeVisible()
      await expect(find('.tile-meta .location', tile)).toContainText('automatisch')
    })
    const otherText = ticketText.replace('# 02: Zwei', '# 03: Drei')

    async function prepare(same, linked) {
      const prior = same ? sessionId : '00000000-0000-4000-8000-000000000031'
      await put(join(worktree, ticket), ticketText)
      const text = linked ? `---\nsessions: ["${prior}"]\n---\n${otherText}` : otherText
      await put(join(project, otherTicket), text)
      await put(join(other, otherTicket), text)
      const git = answers()
      const listed = git.find((item) => item.args.includes('list'))
      if (!listed) throw Error('Git-Antwort für worktree list fehlt')
      listed.stdout += `worktree ${gitPath(other)}\nHEAD ${'b'.repeat(40)}\nbranch refs/heads/minimap/alpha/03-drei\nlocked\n\n`
      listed.stdout += `worktree ${gitPath(worktree)}\nHEAD ${'e'.repeat(40)}\nbranch refs/heads/minimap/alpha/02-zwei\nlocked\n\n`
      await writeFile(answersFile, JSON.stringify(git))
      const original = [
        ...JSON.parse(agents),
        { sessionId: prior, id: 'vorher30', kind: 'background', status: 'idle', cwd: worktree, startedAt: Date.now() }
      ]
      await writeFile(agentsFile, JSON.stringify(original))
      await openProject()
      await occupancy(worktree, true)
      await occupancy(other, false)
      occupied.add(other)
      const root = await realpath(project)
      const start = (path) => host.autopilot.start(root, path, { templates: { 'auto-ticket': 'autopilot-ersatz' } })
      return { original, start }
    }

    async function expectStart(path, title) {
      const current = JSON.parse(await readFile(agentsFile, 'utf8'))
      const started = current.filter((item) => item.sessionId === sessionId)
      expect(started).toHaveLength(1)
      expect(gitPath(started[0].cwd)).toBe(gitPath(path))
      const tile = findAll(`//article[.//h2[normalize-space(.)="${title}"]]`)
      await expect(tile).toHaveCount(1)
      await expect(find('.tile-meta .location', tile)).toContainText('automatisch')
      return current
    }

    for (const same of [true, false]) {
      test(`Arbeitskopie bleibt bis zum Ende belegt, danach ein Start mit ${same ? 'gleicher' : 'frischer'} ID`, async () => {
        const { original, start } = await prepare(same, false)
        expect(await start(ticket)).toMatchObject({ failure: 'busy' })
        expect(JSON.parse(await readFile(agentsFile, 'utf8'))).toEqual(original)
        await finish(worktree)
        expect(await start(ticket)).toMatchObject({ sessionId })
        await expectStart(worktree, '#02 Zwei')
      })
    }

    test('startet mit frischer ID in der anderen Kopie, während der Vorgänger weiterläuft', async () => {
      const { original, start } = await prepare(false, false)
      expect(await start(otherTicket)).toMatchObject({ sessionId })
      const current = await expectStart(other, '#03 Drei')
      expect(current.filter((item) => item.sessionId !== sessionId)).toEqual(original)
      await occupancy(worktree, true)
      await occupancy(other, true)
      expect(await readFile(join(worktree, ticket), 'utf8')).toBe(ticketText)
      expect(await readFile(join(other, otherTicket), 'utf8')).toContain(sessionId)
    })

    test('schützt die verknüpfte Session auch in der anderen Kopie und startet erst nach Freigabe mit gleicher ID', async () => {
      // Die CLI vergibt die neue ID erst beim Start. Vorher belegt die Ticketverknüpfung die Identität.
      const { original, start } = await prepare(true, true)
      const rejected = await start(otherTicket)
      expect(rejected).toMatchObject({ failure: 'busy' })
      expect(rejected).not.toHaveProperty('worktree')
      expect(JSON.parse(await readFile(agentsFile, 'utf8'))).toEqual(original)
      await finish(worktree)
      // Die Ersatzsession hat kein Transkript. Auch die unbekannte Verknüpfung hält bis zur ausdrücklichen Auflösung.
      expect(await start(otherTicket)).toMatchObject({ failure: 'busy' })
      expect(JSON.parse(await readFile(agentsFile, 'utf8'))).toEqual(JSON.parse(agents))
      await put(join(project, otherTicket), otherText)
      await put(join(other, otherTicket), otherText)
      expect(await start(otherTicket)).toMatchObject({ sessionId })
      await expectStart(other, '#03 Drei')
      expect(await readFile(join(worktree, ticket), 'utf8')).toBe(ticketText)
      expect(await readFile(join(other, otherTicket), 'utf8')).toContain(sessionId)
    })
  })
})
