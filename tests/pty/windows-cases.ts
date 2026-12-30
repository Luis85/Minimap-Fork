import { conformanceCases } from './conformance'

/** Ein eigener Ablauf statt Schritten an einem Terminal; `windows-main.ts` führt ihn aus. */
interface WindowsScenario {
  name: string
  scenario: 'git-input'
}

/** Git für Windows in ConPTY fragt nach Anmeldedaten, und niemand sieht es (git/10, viertes Kriterium). */
const gitInput: WindowsScenario = {
  name: 'Git: Eine Abfrage ohne Fenster beendet den Lauf und alle seine Prozesse',
  scenario: 'git-input'
}

// ConPTY schließt die Konsole auch bei installiertem SIGHUP-Handler. Ein
// Programm, das dies ignoriert, und einen hängenden Helfer stellt die Schleife
// in conformance.win32.test.ts nach. Die Fälle behalten dort alle Erwartungen.
const terminalCases = conformanceCases
  .filter(({ program }) => !['never-starts', 'stubborn'].includes(program.kind))
  .map((test) => {
    if (test.program.kind !== 'tree' || !test.expect.treeSurvives) return test
    // Ein verwaister Prozess und ein mit detached gestartetes Kind bleiben
    // im Windows-Job (ADR 0018). Die Unix-Erwartungen bleiben unverändert.
    const mode = test.steps
      ?.flatMap((step) => ('kill' in step ? [step.kill] : 'shutdown' in step ? ['shutdown'] : []))
      .join(', ')
    const name = (test.tree ?? 'session') + ': ' + mode + ' beendet auch ' + test.program.survivor + ' im Job'
    return { ...test, name, expect: { ...test.expect, treeSurvives: false, treeEnds: true } }
  })

export const windowsCases = [...terminalCases, gitInput]
