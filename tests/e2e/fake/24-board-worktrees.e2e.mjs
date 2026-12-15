// Das Board liest Tickets aus den Worktrees (worktree-management/12): Mit aufgezeichneten Antworten
// von git (`git-antworten.json`, tests/fakes/platform.ts) zeigt das Board die Fassung eines Tickets aus
// dem Worktree seines Tickets mit „im Worktree <Name>“, dort neu angelegte Tickets ebenso, und Abhaken
// schreibt in die Kopie im Worktree. Ist der Worktree aufgeräumt, gilt wieder der Hauptordner. Die Regeln
// prüfen tests/unit/shared/workflow/worktree-tickets.test.ts und tests/unit/main/workflow/worktree-board.test.ts;
// hier nur der Weg durch Hauptprozess, Vertrag und Oberfläche.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { Key, expect, find, findAll, innerText, keys, test, waitUntil, e2eRoot } from '../support/harness.mjs'
import { withSeriesProof } from './support/series-proof.mjs'
import { project, showFeatures, lockTicket } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Board mit Tickets aus Worktrees', () => {
    const answersFile = join(e2eRoot, 'git-antworten.json')
    const worktrees = join(e2eRoot, `${projectName}.worktrees`)
    const worktree = join(worktrees, 'alpha-02')
    const branch = 'minimap/alpha/02-zwei'
    const scratch = join(project, '.scratch')
    const minimapDir = join(project, '.minimap')
    // Eigener Ticketpfad: 04c startet eine Umsetzung und behält deren Originalauftrag im Profil.
    const ticketIn = (base, name) => join(base, '.scratch', 'alpha', 'issues', name)
    /** Wie Git Ordner nennt: unter Windows mit `/`. */
    const gitPath = (path) => path.replaceAll('\\', '/')
    const card = (number) =>
      find(`//article[contains(@class, "card")][.//span[@class="ticket-id" and normalize-space(.)="#${number}"]]`)
    const details = () => find('aside.ticket-details')
    const ticketText = (title) =>
      `# ${title}\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [ ] a\n- [ ] b\n\n## Comments\n`

    /** Aufgezeichnete Antworten wie von git 2.48.1: der Ordner als Hauptordner, mit oder ohne den Worktree. */
    const answers = (withWorktree) => [
      { args: ['--version'], stdout: 'git version 2.48.1\n' },
      { args: ['rev-parse', '--verify', '--quiet', 'HEAD'], cwd: project, stdout: `${'d'.repeat(40)}\n` },
      {
        args: ['-c', 'core.longpaths=true', 'worktree', 'list', '--porcelain'],
        cwd: project,
        stdout:
          `worktree ${gitPath(project)}\nHEAD ${'d'.repeat(40)}\nbranch refs/heads/main\n\n` +
          (withWorktree
            ? `worktree ${gitPath(worktree)}\nHEAD ${'b'.repeat(40)}\nbranch refs/heads/${branch}\nlocked added with --lock\n\n`
            : '')
      }
    ]

    async function put(path, text) {
      await mkdir(dirname(path), { recursive: true })
      await writeFile(path, text)
    }

    test.beforeEach(async () => {
      await rm(scratch, { recursive: true, force: true })
      await rm(minimapDir, { recursive: true, force: true })
      for (const base of [project, worktree]) {
        await put(join(base, '.scratch', 'alpha', 'spec.md'), '# Alpha\n')
        await put(ticketIn(base, '02-zwei-worktree.md'), ticketText('02: Zwei'))
        await put(ticketIn(base, '03-drei.md'), ticketText('03: Drei'))
      }
      // Im Worktree geändert und neu angelegt.
      await put(ticketIn(worktree, '02-zwei-worktree.md'), ticketText('02: Zwei im Worktree'))
      await put(ticketIn(worktree, '05-fuenf.md'), ticketText('05: Fünf'))
    })

    test.afterEach(async () => {
      await rm(answersFile, { force: true })
      await rm(worktrees, { recursive: true, force: true })
      await rm(scratch, { recursive: true, force: true })
      await rm(minimapDir, { recursive: true, force: true })
    })

    test('zeigt die Fassung aus dem Worktree, schreibt dorthin und gilt nach dem Aufräumen wieder dem Hauptordner', async () => {
      await writeFile(answersFile, JSON.stringify(answers(true)))
      await openProject()
      await showFeatures()
      await find('button.feature-row*=Alpha').click()
      await expect(find('h1=Alpha')).toBeVisible()

      // Die Fassung aus dem Worktree mit Hinweis, das neue Ticket ebenso, das übrige ohne.
      await expect(find('.card-title', card('02'))).toHaveText('Zwei im Worktree', innerText)
      await expect(find('.in-worktree', card('02'))).toHaveText(/im Worktree\s+alpha-02/, innerText)
      await expect(find('.in-worktree', card('02'))).toHaveAttribute('title', 'im Worktree alpha-02')
      await expect(find('.in-worktree', card('05'))).toBeVisible()
      await expect(find('.in-worktree', card('03'))).not.toBeAttached()

      // Abhaken schreibt in die Kopie im Worktree; der Hauptordner bleibt, wie er war.
      await find('.card-title', card('02')).evaluate((element) => element.focus())
      await keys(Key.Enter)
      await find('.criteria li:nth-child(1) input', details()).click()
      await waitUntil(
        async () => (await readFile(ticketIn(worktree, '02-zwei-worktree.md'), 'utf8')).includes('- [x] a'),
        {
          timeoutMsg: 'Das Kriterium fehlt im Worktree'
        }
      )
      expect(await readFile(ticketIn(project, '02-zwei-worktree.md'), 'utf8')).toBe(ticketText('02: Zwei'))
      await keys(Key.Escape)

      // Aufgeräumt: Git nennt den Worktree nicht mehr. Beim nächsten Blick (alle fünf bis zwanzig Sekunden) gilt der Hauptordner.
      await writeFile(answersFile, JSON.stringify(answers(false)))
      await expect(find('.in-worktree', card('02'))).not.toBeAttached({ timeout: 30_000 })
      await expect(find('.card-title', card('02'))).toHaveText('Zwei', innerText)
      await expect(card('05')).not.toBeAttached()
    })

    test('prüft das Ticket im Hauptbereich mit dem Vergleich seines Worktrees', async () => {
      const content = '---\nstage: verify\n---\n' + ticketText('02: Zwei im Worktree')
      await put(ticketIn(worktree, '02-zwei-worktree.md'), content)
      const file = 'src/summe.ts'
      await put(join(worktree, file), 'neu\n')
      const range = 'main...' + branch
      const flags = ['diff', '--no-color', '--no-ext-diff', '--no-textconv']
      await writeFile(
        answersFile,
        JSON.stringify([
          ...answers(true),
          {
            args: ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z'],
            cwd: gitPath(worktree),
            stdout: '# branch.oid ' + 'b'.repeat(40) + '\0# branch.head ' + branch + '\0'
          },
          {
            args: [...flags, '-z', '--raw', '--numstat', '-M', range, '--'],
            cwd: project,
            stdout: ':100644 100644 1111111 2222222 M\0' + file + '\0' + '1\t1\t' + file + '\0'
          },
          {
            args: ['--literal-pathspecs', ...flags, '-M', range, '--', file],
            cwd: project,
            stdout: '@@ -1 +1 @@\n-alt\n+neu\n'
          }
        ])
      )
      await openProject()
      await showFeatures()
      await find('button.feature-row*=Alpha').click()
      await expect(find('.in-worktree', card('02'))).toBeVisible()
      await find('.card-title', card('02')).evaluate((element) => element.focus())
      await keys(Key.Enter)
      await find('button.review-link', details()).click()
      await expect(find('.review-page h1')).toHaveText(/Zwei im Worktree/)
      await expect(find('.changes-tab')).toHaveText(/1 Datei, \+1 −1/)
      await find('.changes-tab').click()
      await expect(find('.review .added .text')).toHaveText(/neu$/)
      await find('.guide-link').click()
      await find('.guide-diff').click()
      await expect(find('.guided .review .added .text')).toHaveText(/neu$/)
      await keys(Key.Escape)
      await expect(find('.guided .ticket-changes')).not.toBeAttached()
      await expect(find('.guide-position')).toHaveText(/Punkt 1/)
      expect(await readFile(ticketIn(worktree, '02-zwei-worktree.md'), 'utf8')).toBe(content)
    })

    async function prepareGuide(criteria) {
      const content = '---\nstage: verify\n---\n' + ticketText('02: Geführt').replace('- [ ] a\n- [ ] b', criteria)
      await put(ticketIn(worktree, '02-zwei-worktree.md'), content)
      await writeFile(
        answersFile,
        JSON.stringify([
          ...answers(true),
          {
            args: ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z'],
            cwd: gitPath(worktree),
            stdout: '# branch.oid ' + 'b'.repeat(40) + '\0# branch.head ' + branch + '\0'
          },
          {
            args: [
              'diff',
              '--no-color',
              '--no-ext-diff',
              '--no-textconv',
              '-z',
              '--raw',
              '--numstat',
              '-M',
              'main...' + branch,
              '--'
            ],
            cwd: project,
            stdout: ''
          }
        ])
      )
      return content
    }
    test('führt über zwei Features, nimmt die Schnellabnahme zurück und wartet bei Schreibfehlern', async () => {
      const content = await prepareGuide('- [x] Farbe\n  - Prüfung: standard · Blau · workflow:check@v1')
      const beta = join(scratch, 'beta', 'issues', '01-fremd.md')
      const last = join(scratch, 'beta', 'issues', '02-ziel.md')
      await withSeriesProof(
        join(e2eRoot, 'profile'),
        project,
        '.scratch/alpha/issues/02-zwei-worktree.md',
        content,
        async () => {
          await openProject()
          await showFeatures()
          await expect(find('button.review-row*=Geführt')).toBeVisible()
          // Die lokale Wartezeit von Alpha beginnt vor den Einträgen aus Beta.
          await put(join(scratch, 'beta', 'spec.md'), '# Beta\n')
          await put(beta, '# 01: Fremd\n\n**Status:** ready-for-human\n')
          await put(last, '# 02: Ziel\n\n**Status:** ready-for-human\n')
          await expect(find('button.review-row*=Ziel')).toBeVisible()
          await find('.series-entry button').click()
          const query = find('dialog[open] [name=query]')
          await query.fill('nirgends')
          await expect(find('.series-preview')).toHaveText(/Keine passenden Tickets/)
          const submit = find('dialog[open] button[type=submit]')
          await expect(submit).toBeDisabled()
          await query.fill('')
          await expect(find('.series-preview')).toHaveText(/3 Tickets/)
          await submit.click()
          const title = find('.review-page h1')
          await expect(title).toHaveText(/Geführt/)
          await find('.guide-link').click()
          await expect(find('.guided')).toHaveAttribute('inert', '')
          await find('.guide-link').click()
          await expect(find('.guided')).not.toHaveAttribute('inert', '')
          async function quick() {
            await expect(find('.review-meta')).toHaveText(/1 nachgewiesen/)
            await expect(find('.guide-position')).toHaveText(/0 Dateien/)
            await find('.accept-ticket').click()
            await expect(title).toHaveText(/Fremd/)
          }
          await quick()
          await find('.undo-quick').click()
          await expect(title).toHaveText(/Geführt/)
          await quick()
          await writeFile(beta, '# 01: Fremd\n\n**Status:** resolved\n')
          await expect(title).toHaveText(/Ziel/)
          await find('.guide-details').click()
          await find('.accept-ticket').click()
          const unlock = await lockTicket(last)
          try {
            await find('.confirm-decision').click()
            await expect(find('dialog[open] [role=alert]')).toBeVisible()
            await expect(title).toHaveText(/Ziel/)
          } finally {
            await unlock()
          }
          await find('.confirm-decision').click()
          await expect(find('.series-result h1')).toHaveText(/Prüfserie abgeschlossen/)
          await expect(findAll('.series-result li')).toHaveCount(2)
          await find('button.series-outcome*=Geführt').click()
          await expect(title).toHaveText(/Geführt/)
        }
      )
    })

    async function guide(criteria) {
      await prepareGuide(criteria)
      await openProject()
      await showFeatures()
      await find('button.feature-row*=Alpha').click()
      await expect(find('.in-worktree', card('02'))).toBeVisible()
      await find('.card-title', card('02')).evaluate((element) => element.focus())
      await keys(Key.Enter)
      await find('button.review-link', details()).click()
      await expect(find('.changes-tab')).toHaveText(/0 Dateien/)
      await find('.guide-link').click()
    }

    test('führt neun manuelle Kriterien zum selben Zähler in Entscheidung und Dialog', async () => {
      await guide(Array.from({ length: 9 }, (_, i) => '- [x] Sichtprüfung ' + (i + 1)).join('\n'))
      for (let i = 1; i <= 9; i++) {
        await expect(find('.guide-position')).toHaveText(new RegExp('Punkt ' + i + ' von 9'))
        await find('.fulfil').click()
      }
      await expect(find('.guide-summary')).toHaveText(/9 von 9/)
      await find('.accept-ticket').click()
      await expect(find('.manual-count')).toHaveText(/9 von 9/)
      await find('.cancel-decision').click()
      await find('.guide-details').click()
      await expect(find('.review-meta')).toHaveText(/9 nachgewiesen/)
    })

    test('behält nach acht Bestätigungen eine Beanstandung bis zur Rücknahme', async () => {
      await guide(Array.from({ length: 9 }, (_, i) => '- [x] Anzeige ' + (i + 1)).join('\n'))
      for (let i = 0; i < 8; i++) await find('.fulfil').click()
      await find('.object-point').click()
      await find('.observation').fill('Schaltfläche fehlt')
      await find('.save-objection').click()
      await expect(find('.guide-summary')).toHaveText(/8 von 9/)
      await expect(find('.guide-summary')).toHaveText(/Beanstandet/)
      await find('.guide-prev').click()
      await find('.withdraw-point').click()
      await expect(find('.fulfil')).toBeVisible()
    })

    test('eine ausgesetzte automatische Prüfung bleibt auch als letzter Einzelpunkt offen', async () => {
      await guide('- [x] Kein Testlauf\n  - Prüfung: standard · Prüfung ausgesetzt · workflow:check@v1')
      await expect(find('.guide-position')).toHaveText(/Punkt 1 von 1/)
      await expect(find('.fulfil')).not.toBeAttached()
      await find('.finish-point').click()
      await find('.guide-prev').click()
      await expect(find('.guide-position')).toHaveText(/Punkt 1 von 1/)
    })

    // worktree-management/23: Die Details nennen den Worktree, und „Datei öffnen“ zeigt die Kopie in der Vorschau.
    test('Ticket-Details nennen den Worktree; „Datei öffnen“ zeigt die Kopie nur lesend in der Vorschau', async () => {
      await writeFile(answersFile, JSON.stringify(answers(true)))
      await openProject()
      await showFeatures()
      await find('button.feature-row*=Alpha').click()
      await expect(find('.in-worktree', card('02'))).toBeVisible()

      await find('.card-title', card('02')).evaluate((element) => element.focus())
      await keys(Key.Enter)
      await expect(find('.head .in-worktree', details())).toHaveText(/im Worktree\s+alpha-02/, innerText)
      await find('button.open-file', details()).click()

      const copy = () => find('.ticket-copy')
      await expect(find('h1.name', copy())).toHaveText('02-zwei-worktree.md', innerText)
      await expect(find('.bar .in-worktree', copy())).toHaveText(/im Worktree\s+alpha-02/, innerText)
      await expect(find('.markdown', copy())).toHaveText(/Zwei im Worktree/, innerText)
      await expect(find('textarea', copy())).not.toBeAttached()
    })
  })
})
