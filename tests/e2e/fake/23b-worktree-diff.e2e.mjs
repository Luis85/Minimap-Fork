// Der Diff einer Datei aus der Ansicht eines Worktrees (worktree-management/30), mit aufgezeichneten
// Antworten von git (`git-antworten.json`, tests/fakes/platform.ts): von der Liste über ± in den Diff,
// zurück zur Datei in der Liste, der Filter, und eine nicht verfolgte Datei, die der Hauptprozess
// ohne `git` aus dem Ordner des Worktrees liest. Regeln und Grenzen prüfen
// tests/unit/main/git/worktree-diff.test.ts und die Tests der Komponenten.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { e2eRoot, expect, find, keys, test, Key } from '../support/harness.mjs'
import { project, sidebarTab } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test.describe('Diff aus der Ansicht eines Worktrees', () => {
    const answersFile = join(e2eRoot, 'git-antworten.json')
    const worktrees = join(e2eRoot, `${projectName}.worktrees`)
    const worktree = join(worktrees, 'karte-12')
    const branch = 'minimap/board/12-karte'
    /** Wie Git Ordner nennt: unter Windows mit `/`. */
    const gitPath = (path) => path.replaceAll('\\', '/')
    const diff = ['diff', '--no-color', '--no-ext-diff', '--no-textconv']

    const answers = [
      { args: ['--version'], stdout: 'git version 2.48.1\n' },
      { args: ['rev-parse', '--verify', '--quiet', 'HEAD'], cwd: project, stdout: `${'d'.repeat(40)}\n` },
      {
        args: ['-c', 'core.longpaths=true', 'worktree', 'list', '--porcelain'],
        cwd: project,
        stdout:
          `worktree ${gitPath(project)}\nHEAD ${'d'.repeat(40)}\nbranch refs/heads/main\n\n` +
          `worktree ${gitPath(worktree)}\nHEAD ${'b'.repeat(40)}\nbranch refs/heads/${branch}\n\n`
      },
      {
        args: ['--no-optional-locks', 'status', '--porcelain=v2', '--branch', '-z'],
        cwd: gitPath(worktree),
        stdout: `# branch.oid ${'b'.repeat(40)}\0# branch.head ${branch}\0? notiz.md\0`
      },
      { args: ['rev-list', '--count', `main..${branch}`, '--'], cwd: project, stdout: '1\n' },
      { args: ['rev-list', '--count', `${branch}..main`, '--'], cwd: project, stdout: '0\n' },
      {
        args: ['log', '--no-color', '--no-show-signature', '-z', '--max-count=100', '*', `main..${branch}`, '--'],
        cwd: project,
        stdout: `${'b'.repeat(40)}\0Ada Lovelace\0${Math.floor(Date.now() / 1000) - 120}\0Karte: erste Fassung\0`
      },
      {
        args: [...diff, '-z', '--raw', '--numstat', '-M', `main...${branch}`, '--'],
        cwd: project,
        stdout:
          ':100644 100644 1111111 2222222 M\0src/karte.ts\0:100644 000000 3333333 0000000 D\0src/weg.ts\0' +
          '1\t1\tsrc/karte.ts\0' +
          '0\t1\tsrc/weg.ts\0'
      },
      {
        args: ['--literal-pathspecs', ...diff, '-M', `main...${branch}`, '--', 'src/karte.ts'],
        cwd: project,
        stdout:
          'diff --git a/src/karte.ts b/src/karte.ts\nindex 1111111..2222222 100644\n' +
          '--- a/src/karte.ts\n+++ b/src/karte.ts\n@@ -1,2 +1,2 @@\n eins\n-zwei\n+ZWEI\n'
      }
    ]

    test.beforeEach(async () => {
      await mkdir(worktree, { recursive: true })
      await writeFile(join(worktree, 'notiz.md'), 'noch offen\n')
      await writeFile(answersFile, JSON.stringify(answers))
    })

    test.afterEach(async () => {
      await rm(answersFile, { force: true })
      await rm(worktrees, { recursive: true, force: true })
    })

    test('± öffnet den Diff, zurück steht der Fokus auf der Datei; eine offene Datei liest Minimap selbst', async () => {
      await openProject()
      await sidebarTab('worktrees').click()
      await find('//li[@data-worktree-item][.//*[contains(@class,"name")][normalize-space(.)="karte-12"]]').click()
      const details = find('.worktree-details')
      await expect(find('.file-row.gone .path', details)).toHaveText('src/weg.ts')

      await find('input[aria-label="Geänderte Dateien filtern"]', details).fill('KARTE')
      await expect(find('.file-row.gone', details)).not.toBeAttached()

      await find('button[aria-label="Diff von src/karte.ts"]', details).click()
      const pane = find('.worktree-diff')
      await expect(find('h1', pane)).toHaveText('src/karte.ts')
      await expect(find('.facts', pane)).toHaveText(/geändert[^]*\+1 −1[^]*minimap\/board\/12-karte ← main/)
      await expect(find('tr.added .text', pane)).toHaveText('ZWEI')
      await expect(find('tr.removed .text', pane)).toHaveText('zwei')
      await find('button.back', pane).click()
      await expect(pane).not.toBeAttached()
      await expect(find('//button[normalize-space(.)="src/karte.ts"]', details)).toBeFocused()

      await find('button[aria-label="Diff von notiz.md"]', details).click()
      await expect(find('tr.added .text', pane)).toHaveText('noch offen')
      await expect(find('.facts', pane)).toHaveText(/nicht verfolgt[^]*Offene Änderungen/)
      await keys(Key.Escape)
      await expect(pane).not.toBeAttached()
      await expect(find('//button[normalize-space(.)="notiz.md"]', details)).toBeFocused()
    })
  })
})
