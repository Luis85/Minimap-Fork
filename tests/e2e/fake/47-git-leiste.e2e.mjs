// Die Git-Leiste (git/06): Mit aufgezeichneten Antworten von git (`git-antworten.json`,
// tests/fakes/platform.ts) öffnet der Knopf in der Statusleiste die Leiste rechts; sie zeigt
// Änderungen und Verlauf, die Details eines Commits und den Diff einer Datei im Feld.
// Die Regeln für Leser, Spuren und Zeilen prüfen die Tests unter tests/unit/shared/git/ und
// tests/unit/renderer/src/git-bar/.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, findAll, inPage, innerText, Key, keys, page, test, e2eRoot } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'
import { project } from './support/shared.mjs'
import { nordlicht } from './support/nordlicht.mjs'

const TOP = 'c'.repeat(40)
const ROOT = 'b'.repeat(40)
const READ = ['--no-optional-locks', '--no-replace-objects']
const DIFF = ['--no-color', '--no-ext-diff', '--no-textconv']
const SHOW = ['show', ...DIFF, '-m', '--first-parent']

/** Ein Repo mit zwei Commits auf `main`, eine geänderte Datei im Arbeitsordner. */
const answers = () => [
  { args: ['--version'], stdout: 'git version 2.48.1\n' },
  {
    args: [...READ, 'status', '--porcelain=v2', '--branch', '-z'],
    stdout:
      `# branch.oid ${TOP}\0# branch.head main\0# branch.upstream origin/main\0# branch.ab +0 -0\0` +
      `1 .M N... 100644 100644 100644 ${'a'.repeat(40)} ${'a'.repeat(40)} notiz.md\0`
  },
  {
    args: [...READ, 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all'],
    stdout:
      `# branch.oid ${TOP}\0# branch.head main\0# branch.upstream origin/main\0# branch.ab +0 -0\0` +
      `1 .M N... 100644 100644 100644 ${'a'.repeat(40)} ${'a'.repeat(40)} notiz.md\0`
  },
  { args: [...READ, 'diff', '--cached', ...DIFF, '-z', '--raw', '--numstat', '-M', '--'], stdout: '' },
  {
    args: [...READ, 'diff', ...DIFF, '-z', '--raw', '--numstat', '-M', '--'],
    stdout: ':100644 100644 aaaaaaa 0000000 M\0notiz.md\x001\t0\tnotiz.md\0'
  },
  {
    args: [
      ...READ,
      'log',
      '--no-color',
      '--no-show-signature',
      '-z',
      '--first-parent',
      '--max-count=101',
      '*',
      'HEAD',
      '--'
    ],
    stdout:
      `${TOP}\0${ROOT}\0Ada Lovelace\x001796904000\0Karte zeichnen\0main, origin/main\0` +
      `${ROOT}\0\0Ada Lovelace\x001796900400\0Erste Fassung\0\0`
  },
  {
    args: [...READ, 'show', '-s', '--no-color', '--no-show-signature', '-z', '*', TOP, '--'],
    stdout: `${TOP}\0${ROOT}\0Ada Lovelace\x001796904000\0Karte zeichnen\n\nMit Legende.\n\0`
  },
  {
    args: [...READ, ...SHOW, '-z', '--raw', '--numstat', '-M', '--format=', TOP, '--'],
    stdout: ':100644 100644 aaaaaaa bbbbbbb M\0karte.md\x002\t1\tkarte.md\0'
  },
  {
    args: [...READ, '--literal-pathspecs', ...SHOW, '-M', '--format=', TOP, '--', 'karte.md'],
    stdout:
      'diff --git a/karte.md b/karte.md\n--- a/karte.md\n+++ b/karte.md\n@@ -1,2 +1,3 @@\n Karte\n-alt\n+neu\n+Legende\n'
  }
]

nordlicht(({ openProject }) => {
  test('öffnet die Git-Leiste über die Statusleiste, zeigt Verlauf, Details und Diff im Feld', async () => {
    const gitDir = join(project, '.git')
    const answersFile = join(e2eRoot, 'git-antworten.json')
    const bar = () => find('#environment-git-bar')
    try {
      await mkdir(gitDir, { recursive: true })
      await writeFile(join(gitDir, 'HEAD'), 'ref: refs/heads/main\n')
      await writeFile(answersFile, JSON.stringify(answers()))
      await openProject()
      const toggle = find('.statusbar .git-toggle')
      await expect(find('.branch', toggle)).toHaveText('main', innerText)
      await expect(bar()).not.toBeAttached()

      await toggle.click()
      await expect(bar()).toBeVisible()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      await expect(toggle).toHaveAttribute('aria-controls', 'environment-right-sidebar')
      await expect(find('#environment-right-sidebar #environment-git-bar')).toBeVisible()
      await expect(
        findAll('#environment-right-sidebar [role="separator"][aria-controls="environment-right-sidebar"]')
      ).toHaveCount(1)
      await expect(findAll('#environment-git-bar .resizer')).toHaveCount(0)
      await expect(find('#environment-git-bar .files-unstaged')).toContainText('notiz.md', innerText)
      await expect(find('#environment-git-bar .git-head .sub')).toContainText('origin/main', innerText)
      const subjects = () => findAll('#environment-git-bar .commit .subject')
      await expect(subjects()).toHaveCount(2)

      await find('#environment-git-bar .commit-row').click()
      const details = find('#environment-git-bar .details')
      await expect(details).toContainText('Mit Legende.', innerText)
      await find('.file-row', details).click()
      await expect(findAll('.git-diff tr.added')).toHaveCount(2)
      await expect(find('.git-diff tr.removed')).toContainText('alt', innerText)

      // Der Diff liegt als Overlay über der Ansicht davor: Esc holt sie zurück, ein Klick zeigt ihn wieder.
      await keys(Key.Escape)
      await expect(find('.git-diff')).not.toBeAttached()
      await find('.file-row', details).click()
      await expect(findAll('.git-diff tr.added')).toHaveCount(2)
      await find('.git-diff .close-pane').click()
      await expect(find('.git-diff')).not.toBeAttached()

      // Das Branch-Menü ist breiter als die Leiste ganz rechts: Es bleibt trotzdem ganz im Fenster.
      await find('#environment-git-bar .branch-button').click()
      const popover = find('#environment-git-bar .branch-popover')
      await expect(popover).toBeVisible()
      const overflow = await inPage(() => {
        const box = document.querySelector('#environment-git-bar .branch-popover')?.getBoundingClientRect()
        return box ? { left: box.left, right: box.right - document.documentElement.clientWidth } : undefined
      })
      expect(overflow?.left).toBeGreaterThanOrEqual(0)
      expect(overflow?.right).toBeLessThanOrEqual(0)
      await find('#environment-git-bar .branch-button').click()
      await expect(popover).not.toBeAttached()

      // ⌘⇧G bzw. Strg+Umschalt+G, wie das Menü es auslöst, schließt sie wieder.
      await host.menu.clickIdOnPage('git-bar-toggle', page())
      await expect(bar()).not.toBeAttached()
    } finally {
      await rm(answersFile, { force: true })
      await rm(gitDir, { recursive: true, force: true })
    }
  })
})
