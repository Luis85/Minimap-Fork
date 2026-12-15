// Der Diff einer Datei aus der Ansicht eines Worktrees (worktree-management/30), mit aufgezeichneten
// Antworten von git (`git-antworten.json`, tests/fakes/platform.ts): von der Liste über ± in den Diff,
// zurück zur Datei in der Liste, der Filter, und eine nicht verfolgte Datei, die der Hauptprozess
// ohne `git` aus dem Ordner des Worktrees liest. Dazu ein Commit zum Aufklappen (34). Regeln und Grenzen
// prüfen tests/unit/main/git/worktree-diff.test.ts, worktree-commits.test.ts und die Tests der Komponenten.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { projectName } from '../fixtures/fixtures.mjs'
import { e2eRoot, expect, find, findAll, keys, test, Key } from '../support/harness.mjs'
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
    const commit = 'b'.repeat(40)
    const options = ['--no-color', '--no-ext-diff', '--no-textconv']
    const diff = ['diff', ...options]
    const read = '--no-optional-locks'
    const merges = ['-c', 'log.diffMerges=separate']
    const show = ['show', ...options, '--no-show-signature', '--root', '-m', '--first-parent']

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
      },
      {
        args: [read, 'show', '-s', '--no-color', '--no-show-signature', '-z', '*', commit, '--'],
        cwd: project,
        stdout: `${commit}\0${'d'.repeat(40)}\0Ada Lovelace\x001796910800\0Karte: erste Fassung\n\nWarum:\n  - Platz für den Status\n\0`
      },
      {
        args: [read, ...merges, ...show, '-z', '--raw', '--numstat', '-M', '--format=', commit, '--'],
        cwd: project,
        stdout:
          ':100644 100644 1111111 2222222 M\0src/karte.ts\0:100644 100644 4444444 5555555 R090\0src/alt.ts\0src/neu.ts\0' +
          '1\t1\tsrc/karte.ts\0' +
          '1\t0\t\0src/alt.ts\0src/neu.ts\0'
      },
      {
        args: [
          read,
          ...merges,
          '--literal-pathspecs',
          ...show,
          '-M',
          '--format=',
          commit,
          '--',
          'src/neu.ts',
          'src/alt.ts'
        ],
        cwd: project,
        stdout:
          'diff --git a/src/alt.ts b/src/neu.ts\nsimilarity index 90%\nrename from src/alt.ts\nrename to src/neu.ts\n' +
          'index 4444444..5555555 100644\n--- a/src/alt.ts\n+++ b/src/neu.ts\n@@ -1 +1,2 @@\n eins\n+im Commit\n'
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

    /** Öffnet die Ansicht des Worktrees. */
    const openDetails = async () => {
      await openProject()
      await sidebarTab('worktrees').click()
      await find('//li[@data-worktree-item][.//*[contains(@class,"name")][normalize-space(.)="karte-12"]]').click()
      return find('.worktree-details')
    }

    test('± öffnet den Diff, zurück steht der Fokus auf der Datei; eine offene Datei liest Minimap selbst', async () => {
      const details = await openDetails()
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

    test('ein Commit klappt auf zu Nachricht und Dateien; nach seinem Diff ist er noch offen (34)', async () => {
      const details = await openDetails()
      const row = find('button.commit-row', details)
      await expect(row).toHaveAttribute('aria-expanded', 'false')
      await row.focus()
      await keys(Key.Enter)
      await expect(row).toHaveAttribute('aria-expanded', 'true')
      const body = find('.commit-body', details)
      await expect(find('.commit-message', body)).toHaveText('Warum: - Platz für den Status')
      await expect(findAll('.file-row', body)).toHaveCount(2)

      await find('button[aria-label="Diff von src/neu.ts in bbbbbbbb"]', body).click()
      const pane = find('.worktree-diff')
      await expect(find('h1', pane)).toHaveText('src/alt.ts→ nach src/neu.ts')
      await expect(find('.facts', pane)).toHaveText(/umbenannt[^]*\+1 −0[^]*Commit bbbbbbbb/)
      await expect(find('tr.added .text', pane)).toHaveText('im Commit')
      await find('button.back', pane).click()
      await expect(pane).not.toBeAttached()
      await expect(row).toHaveAttribute('aria-expanded', 'true')
      await expect(find('//button[contains(normalize-space(.),"src/neu.ts")]', body)).toBeFocused()
    })
  })
})
