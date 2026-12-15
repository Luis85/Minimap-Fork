// Worktree aufräumen (worktree-management/11): Mit aufgezeichneten Antworten von git
// (`git-antworten.json`, tests/fakes/platform.ts) wird ein Worktree erst voraus, dann
// zusammengeführt (auch per Squash, worktree-management/17); der Reiter „Worktrees“ bietet
// „Aufräumen“ an, die Rückfrage nennt die ignorierten Dateien, und nach „Aufräumen“ ist er weg. Die Reihenfolge der Schritte und
// jede Verweigerung prüfen tests/unit/main/git/worktree-cleanup.test.ts; hier nur der Weg
// durch Hauptprozess, Vertrag und Oberfläche.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { expect, find, test, e2eRoot } from '../support/harness.mjs'
import { project, sidebarTab } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Worktree aufräumen', () => {
    const root = e2eRoot
    const answersFile = join(root, 'git-antworten.json')
    // Ein eigener Name: Das Gedächtnis im Testprofil merkt ihn danach als entfernt.
    const worktree = join(root, `${projectName}.worktrees`, 'aufraeumen-35')
    const branch = 'minimap/terminal/35-aufraeumen'
    const branchHead = 'b'.repeat(40)
    /** Wie Git Ordner nennt: unter Windows mit `/`. */
    const gitPath = (path) => path.replaceAll('\\', '/')
    const longPaths = ['-c', 'core.longpaths=true', 'worktree']

    const status = ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z']
    const clean = { cwd: gitPath(worktree), stdout: `# branch.oid ${branchHead}\0# branch.head ${branch}\0` }
    const squashComparison = (base, tip) => [
      {
        args: ['--literal-pathspecs', 'diff', '--name-only', '-z', '--no-renames', `${base}...${tip}`, '--', '.'],
        cwd: project,
        stdout: 'src/a.ts\0'
      },
      {
        args: ['--literal-pathspecs', 'diff', '--quiet', '--no-ext-diff', '--no-textconv', base, tip, '--', 'src/a.ts'],
        cwd: project,
        stdout: ''
      }
    ]

    /**
     * Aufgezeichnete Antworten wie von git 2.48.1; `ahead`: Commits voraus. Nach dem
     * Zusammenführen steht der Hauptordner auf dem Commit des Branches: Erst ein neuer
     * HEAD lässt den Beobachter wieder zählen (er merkt sich die Zahl je Paar von Commits).
     */
    const answers = (ahead, squash = false) => {
      const mainHead = ahead === 0 ? branchHead : 'd'.repeat(40)
      return [
        { args: ['--version'], stdout: 'git version 2.48.1\n' },
        { args: ['rev-parse', '--verify', '--quiet', 'HEAD'], cwd: project, stdout: `${mainHead}\n` },
        {
          args: [...longPaths, 'list', '--porcelain'],
          cwd: project,
          stdout:
            `worktree ${gitPath(project)}\nHEAD ${mainHead}\nbranch refs/heads/main\n\n` +
            // Ohne Sperre: Eine fremde löst Minimap nie, und von diesem Worktree weiß es nicht, dass er seiner ist.
            `worktree ${gitPath(worktree)}\nHEAD ${branchHead}\nbranch refs/heads/${branch}\n\n`
        },
        { args: status, ...clean },
        { args: [...status, '--untracked-files=all'], ...clean },
        { args: ['rev-list', '--count', `main..${branch}`, '--'], cwd: project, stdout: `${ahead}\n` },
        {
          args: ['merge-base', '--is-ancestor', '--', branch, mainHead],
          cwd: project,
          stdout: '',
          exitCode: ahead === 0 ? 0 : 1
        },
        {
          args: [
            'ls-files',
            '--others',
            '--ignored',
            '--exclude-standard',
            '--directory',
            '--no-empty-directory',
            '-z'
          ],
          cwd: gitPath(worktree),
          stdout: '.env\0node_modules/\0'
        },
        // Der Git-Ersatz nimmt den Worktree aus der Liste. Für die erneute Prüfung bleibt der Hauptordner.
        {
          args: ['-c', 'status.showUntrackedFiles=all', ...longPaths, 'remove', '--', gitPath(worktree)],
          cwd: project,
          stdout: '',
          removesWorktree: true
        },
        { args: ['branch', '-d', '--', branch], cwd: project, stdout: '', exitCode: ahead === 0 ? 0 : 1 },
        // Squash-Merge (worktree-management/17): Jede geänderte Datei steht in der Basis genauso.
        ...(squash
          ? [
              // Der Beobachter vergleicht Namen. Vor update-ref prüft Minimap beide Commits neu.
              ...squashComparison('main', branch),
              ...squashComparison(mainHead, branchHead),
              // Gelöscht nur auf dem geprüften Commit (Review-Fund, ADR 0016): `update-ref` statt `branch -D`.
              {
                args: ['update-ref', '--no-deref', '-d', '--', `refs/heads/${branch}`, branchHead],
                cwd: project,
                stdout: ''
              }
            ]
          : [])
      ]
    }

    test.beforeEach(async () => {
      await mkdir(worktree, { recursive: true })
    })

    test.afterEach(async () => {
      await rm(answersFile, { force: true })
      await rm(join(root, `${projectName}.worktrees`), { recursive: true, force: true })
    })

    test('räumt einen zusammengeführten Worktree nach der Rückfrage auf', async () => {
      // Erst voraus: So merkt sich Minimap, dass der Branch Commits hatte.
      await writeFile(answersFile, JSON.stringify(answers(2)))
      await openProject()
      await sidebarTab('worktrees').click()
      const panel = find('#sidebar-panel-worktrees')
      const item = find(
        '//li[@data-worktree-item][.//*[contains(@class,"name")][normalize-space(.)="aufraeumen-35"]]',
        panel
      )
      await expect(find('.state', item)).toHaveText('2 Commits voraus')
      await expect(find('.step', item)).not.toBeAttached()

      // Dann zusammengeführt: Der Schritt „Aufräumen“ steht als Wort in der Zeile und zuerst im Menü (worktree-management/32).
      await writeFile(answersFile, JSON.stringify(answers(0)))
      await expect(find('.state', item)).toHaveText('zusammengeführt', { timeout: 30_000 })
      await expect(find('.step', item)).toHaveText('Aufräumen')
      await item.click({ button: 'right' })
      await find('[role="menuitem"]=Aufräumen').click()

      const dialog = find('dialog[open]')
      await expect(find('h1', dialog)).toHaveText('aufraeumen-35 aufräumen?')
      await expect(dialog).toContainText('Geht verloren')
      await expect(dialog).toContainText('.env')
      await expect(find('button.cancel', dialog)).toBeFocused()
      await expect(find('button.confirm', dialog)).toBeEnabled()
      await find('button.confirm', dialog).click()

      await expect(find('dialog[open]')).not.toBeAttached()
      await expect(find('.empty', panel)).toHaveText('Keine Worktrees', { timeout: 30_000 })
    })

    test('erkennt einen Squash-Merge und räumt ihn samt Branch auf (worktree-management/17)', async () => {
      await writeFile(answersFile, JSON.stringify(answers(2, true)))
      await openProject()
      await sidebarTab('worktrees').click()
      const panel = find('#sidebar-panel-worktrees')
      const item = find(
        '//li[@data-worktree-item][.//*[contains(@class,"name")][normalize-space(.)="aufraeumen-35"]]',
        panel
      )
      await expect(find('.state', item)).toHaveText('zusammengeführt (Squash)', { timeout: 30_000 })
      await expect(find('.step', item)).toHaveText('Aufräumen')
      await item.click({ button: 'right' })
      await find('[role="menuitem"]=Aufräumen').click()
      const dialog = find('dialog[open]')
      await expect(find('h1', dialog)).toHaveText('aufraeumen-35 aufräumen?')
      await find('button.confirm', dialog).click()
      await expect(find('dialog[open]')).not.toBeAttached()
      await expect(find('.empty', panel)).toHaveText('Keine Worktrees', { timeout: 30_000 })
    })
  })
})
