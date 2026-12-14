// Was hier bleibt, gehört zu Job 08 „Parallel in Worktrees arbeiten“ (technik/213), übergeben von
// technik/209. Die Fälle zu Job 03 stehen unter tests/e2e/jobs/03-mit-einer-session-arbeiten/.
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, find, innerText, test } from '../support/harness.mjs'
import { project } from '../support/shared.mjs'
import { nordlicht } from '../support/nordlicht.mjs'

nordlicht(({ openProject }) => {
  test('zeigt den Git-Branch in der Statusleiste und folgt einem Wechsel', async () => {
    const gitDir = join(project, '.git')
    const branch = () => find('.statusbar .branch')
    await openProject()
    await expect(branch()).not.toBeAttached()
    try {
      await mkdir(gitDir)
      await writeFile(join(gitDir, 'HEAD'), 'ref: refs/heads/codex/anzeige\n')
      await expect(branch()).toHaveText('codex/anzeige', innerText)
      await expect(branch()).toHaveAttribute('title', 'Branch: codex/anzeige')

      await writeFile(join(gitDir, 'HEAD'), 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678\n')
      await expect(branch()).toHaveText('a1b2c3d', innerText)
    } finally {
      await rm(gitDir, { recursive: true, force: true })
    }
    await expect(branch()).not.toBeAttached()
  })
})
