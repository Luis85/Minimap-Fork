// Die Unit-Tests eines Entwurfs in der CI (testarchitektur/99): welche laufen und in wie vielen Teilen.
import { describe, expect, it } from 'vitest'
import { draftTestOutput, draftTestParts, draftTestSteps } from '../../../scripts/lib/draft-tests.mjs'

const sources = [
  { path: 'tests/unit/main/styles.test.ts', text: "readFileSync('src/renderer/src/styles/tokens.css')" },
  { path: 'tests/unit/shared/flow.testutil.ts', text: "new URL('../../../fixtures/workflow-board/a.md', x)" },
  { path: 'tests/unit/shared/flow.test.ts', text: "import { flow } from './flow.testutil'" },
  { path: 'tests/unit/scripts/ci.test.ts', text: "new URL('../../../.github/workflows/x.yml', import.meta.url)" },
  { path: 'tests/unit/shared/plain.test.ts', text: "import { a } from '@src/shared/a'" }
]
const steps = (files: string[], part = '1/1') =>
  draftTestSteps('node', '/r', { files, sources, base: 'origin/main', part })
const named = (files: string[], part?: string) => steps(files, part).map(({ name }) => name)
const readers = (files: string[], part?: string) =>
  steps(files, part)
    .find(({ name }) => name.startsWith('Tests, die'))
    ?.args.filter((arg) => arg.endsWith('.test.ts')) ?? []

describe('draftTestSteps', () => {
  it('fährt bei Quelltext nur die gegen die Basis betroffenen Tests und einmal die Regeltests', () => {
    expect(named(['src/main/a.ts'])).toEqual(['Betroffene Unit-Tests', 'Regeltests'])
    const [affected, rules] = steps(['src/main/a.ts'])
    expect(affected?.args.join(' ')).toContain(
      'run --passWithNoTests --changed origin/main --shard=1/1 --project node '
    )
    expect(affected?.args).not.toContain('lint')
    expect(rules?.args).toContain('tests/lint/feste-texte.test.ts')
  })

  it.each([
    'package.json',
    'package-lock.json',
    '.nvmrc',
    'vitest.config.ts',
    'packages/extension-api/template/package.json',
    'packages/extension-api/template/vite.config.ts',
    'tsconfig.base.json',
    'tests/unit/setup-dom.ts',
    'tests/unit/dom-reset.ts'
  ])('fährt bei %s alle', (file) => {
    const [all] = steps(['src/main/a.ts', file])
    expect(all?.name).toBe('Alle Unit-Tests')
    expect(all?.args).not.toContain('--changed')
    expect(draftTestParts([file], [])).toBe(4)
  })

  it('fährt ohne Dateiliste alle: Der Umfang ist unbekannt', () => {
    expect(named([])[0]).toBe('Alle Unit-Tests')
    expect(draftTestParts([], [])).toBe(4)
  })

  it('wählt für CSS, Fixtures und Workflows die Tests, die sie lesen, auch über eine Testhilfe', () => {
    expect(readers(['src/renderer/src/styles/tokens.css'])).toEqual(['tests/unit/main/styles.test.ts'])
    expect(readers(['fixtures/workflow-board/b.md'])).toEqual(['tests/unit/shared/flow.test.ts'])
    expect(readers(['.github/workflows/checks.yml'])).toEqual(['tests/unit/scripts/ci.test.ts'])
    expect(readers(['src/main/plain.ts'])).toEqual([])
    // Nur der Name zählt, nicht der Ordner: `styles` oder `components` nennen zu viele Tests.
    expect(readers(['src/renderer/src/styles/other.css'])).toEqual([])
  })

  it('verteilt die Leser auf alle Teile, jeden genau einmal, und fährt die Regeltests nur im letzten', () => {
    const files = ['src/shared/a.ts', 'src/renderer/src/styles/tokens.css', 'fixtures/workflow-board/b.md']
    const own = (part: string) => readers(files, part)
    expect([...own('1/2'), ...own('2/2')].sort()).toEqual(readers(files))
    expect(own('1/2')).toHaveLength(1)
    expect(named(files, '1/2')).not.toContain('Regeltests')
    expect(named(files, '2/2')).toContain('Regeltests')
    // Mehr Teile als Leser: Der dritte hat keinen und ruft Vitest dafür nicht auf.
    expect(named(files, '3/3')).toEqual(['Betroffene Unit-Tests', 'Regeltests'])
  })
})

describe('draftTestParts', () => {
  const reaching = (count: number) => [
    { path: 'src/main/a.ts', text: '' },
    ...Array.from({ length: count }, (_, index) => ({
      path: `tests/unit/${index}.test.ts`,
      text: "import '@src/main/a'"
    }))
  ]

  it('richtet sich nach der Zahl der erreichten Tests: einer bis 700, höchstens vier', () => {
    const parts = (count: number) => draftTestParts(['src/main/a.ts', 'docs/a.md'], reaching(count))
    expect([0, 700, 701, 1401, 9000].map(parts)).toEqual([1, 1, 2, 3, 4])
  })

  it('nimmt ohne den Code die meisten Teile: Der Umfang ist unbekannt', () => {
    expect(draftTestParts(['src/main/a.ts'], null)).toBe(4)
  })

  it('schreibt die Teile als Liste für die Matrix', () => {
    expect(draftTestOutput('src/main/a.ts\r\n', reaching(3))).toBe('unit_teile=[1]\n')
    expect(draftTestOutput('src/main/a.ts\n', reaching(1000))).toBe('unit_teile=[1,2]\n')
  })
})
