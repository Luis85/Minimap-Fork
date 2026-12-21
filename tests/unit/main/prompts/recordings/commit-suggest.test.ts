/**
 * Aufzeichnung des heutigen Texts (cli-aufrufe/14): Commit-Vorschlag, die Eingabe für stdin von `claude -p` aus
 * `buildCommitSuggestPrompt` (`shared/git/commit-suggest.ts`): englische Anweisung und der Diff, über 32 000 Zeichen
 * an einer Zeilengrenze gekürzt.
 */
import { it } from 'vitest'
import { buildCommitSuggestPrompt } from '@src/shared/git/commit-suggest'
import { expectGolden } from '@tests/unit/shared/prompts/golden'

const diff = [
  'diff --git a/src/a.ts b/src/a.ts',
  '--- a/src/a.ts',
  '+++ b/src/a.ts',
  '@@ -1,2 +1,2 @@',
  '-const a = 1',
  '+const a = 2 // Grenze erhöht',
  ' const b = 2'
].join('\n')

it('kurzer Diff', () => {
  expectGolden('commit-suggest/diff.en.txt', buildCommitSuggestPrompt(diff))
})

it('langer Diff, an einer Zeilengrenze gekürzt', () => {
  const lines = Array.from({ length: 1200 }, (_, index) => `+Zeile ${index} mit Inhalt für den Diff`)
  expectGolden('commit-suggest/diff-lang.en.txt', buildCommitSuggestPrompt([diff, ...lines].join('\n')))
})
