// Job 08 „Parallel in Worktrees arbeiten“, Use Case 3 (job.md).
import { join } from 'node:path'
import { byRole, expect, test } from '../../support/harness.mjs'
import { nordlicht } from '../../support/nordlicht.mjs'
import { confirmParallel, project, writerQuestion } from '../../support/shared.mjs'
import {
  answerGit,
  answerTrust,
  useStartState,
  gitPath,
  main,
  repoWithWorktree,
  showWorktrees,
  startedIn,
  worktreeEntry,
  worktreesDir
} from './ausgangslage.mjs'

const name = 'karte-12'
const branch = 'minimap/board/12-karte'
const title = 'Karte im Worktree bauen'
const worktree = join(worktreesDir, name)
/** Dazu der Branch des Worktrees und der Basis: Beides steht im Auftrag. */
const answers = () => [
  ...repoWithWorktree({ name, branch }),
  { args: ['symbolic-ref', '--quiet', '--short', 'HEAD'], cwd: gitPath(worktree), stdout: `${branch}\n` },
  { args: ['symbolic-ref', '--quiet', '--short', 'HEAD'], cwd: project, stdout: 'main\n' }
]
const picker = () => byRole('dialog', 'Session mit Vorlage starten')
const busy = () => byRole('dialog', `In ${name} läuft schon eine Session`)

nordlicht(({ openProject }) => {
  test.describe('Parallel in Worktrees arbeiten › Einen Worktree zusammenführen lassen', () => {
    const { runInBackground } = useStartState()

    // Claude Code fragt im nachgebauten `claude --bg` nach dem Vertrauen in den Worktree
    // (tests/e2e/fixtures/fake-claude-bg.cjs) und schreibt die Session mit ihrem Startordner in agents.json.
    test('Eine Session mit der Vorlage „Worktree zusammenführen“ arbeitet im Worktree, neben der laufenden', async () => {
      await test.step('Umgebung Nordlicht öffnen, im Worktree karte-12 läuft eine Session; Bereich „Worktrees“', async () => {
        await runInBackground({ id: 'worktree23', name: title, folder: worktree })
        await answerGit(answers())
        await openProject()
        await showWorktrees()
        // Erst wenn die Liste die laufende Session kennt, kann der Start nach ihr fragen.
        await expect(byRole('button', title, worktreeEntry(name))).toBeVisible()
      })

      await test.step('Eintrag karte-12 anklicken', async () => {
        await worktreeEntry(name).click()
        await expect(byRole('heading', name, main())).toBeVisible()
      })

      await test.step('„Zusammenführen …“', async () => {
        await byRole('button', 'Zusammenführen …', main()).click()
        await expect(byRole('radio', /^Worktree zusammenführen/, picker())).toBeChecked()
      })

      await test.step('Der Auftrag nennt Worktree, Branch und Basis', async () => {
        await expect(byRole('textbox', 'Prompt', picker())).toHaveValue(
          // Ohne den Absatz „… merge nicht selbst“: Zusammenführen soll der Agent hier gerade.
          /^(?![\s\S]*merge nicht selbst)Führe den Worktree karte-12 zusammen\.[\s\S]*\nBranch: minimap\/board\/12-karte\nBasis: main\n/
        )
      })

      await test.step('„Session starten“', async () => {
        await byRole('button', /^Session starten/, picker()).click()
        await expect(busy()).toBeVisible()
      })

      await test.step('„Trotzdem hier starten“', async () => {
        await byRole('button', 'Trotzdem hier starten', busy()).click()
        await expect(busy()).not.toBeAttached()
        // Die Wahl des Ordners gilt nicht als Zustimmung: Der Hauptprozess fragt nach dem parallelen Schreiber.
        await expect(writerQuestion()).toBeVisible()
      })

      await test.step('„Einmal parallel starten“, auch für den Start im Terminal', async () => {
        await confirmParallel()
        // Das nachgebaute `claude --bg` verlangt nach dem ersten Versuch einen Start im Terminal, der wieder fragt.
        await confirmParallel()
        await expect(writerQuestion()).not.toBeAttached()
      })

      await test.step('Claude Code fragt im Terminal nach dem Vertrauen, „j“', async () => {
        await answerTrust()
        await expect(byRole('button', `Worktree ${name}`, main())).toBeVisible()
      })

      await test.step('Die neue Session startete im Worktree', async () => {
        await startedIn('vertraut1', worktree)
      })
    })
  })
})
