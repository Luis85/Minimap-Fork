// Welche Spec-Dateien der ersten Stufe ein Diff berührt (`node tests/e2e/run.mjs --affected`).
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { AREAS, affectedSpecs } from '../../../scripts/lib/e2e-affected.mjs'

const specs = readdirSync(join(import.meta.dirname, '../../e2e/fake')).filter((name) => name.endsWith('.e2e.mjs'))

describe('affectedSpecs', () => {
  it('nennt für einen Bereich der Oberfläche seine Specs', () => {
    expect(affectedSpecs(['src/renderer/src/components/workflow/BoardCard.vue'], specs)).toEqual({
      scope: 'files',
      files: [
        '04-workflow-board.e2e.mjs',
        '04b-workflow-board-features.e2e.mjs',
        '04c-workflow-board-sessions.e2e.mjs',
        '22d-seitenleiste-listen.e2e.mjs',
        '24-board-worktrees.e2e.mjs'
      ]
    })
  })

  it('nimmt für den Rahmen alle Specs der Seitenleiste mit (app-rahmen/64–76)', () => {
    const selection = affectedSpecs(['src/renderer/src/frame/ribbon.ts'], specs)
    const sidebar = specs.filter((name) => name.startsWith('22'))
    expect(sidebar.length).toBeGreaterThan(2)
    expect(selection).toMatchObject({ scope: 'files', files: expect.arrayContaining(sidebar) })
  })

  it('nimmt für die Git-Leiste ihre Spec (git/06)', () => {
    expect(affectedSpecs(['src/renderer/src/components/git-bar/GitBar.vue'], specs)).toEqual({
      scope: 'files',
      files: ['47-git-leiste.e2e.mjs']
    })
  })

  it('nimmt beim Bereich den längsten passenden Pfad', () => {
    expect(affectedSpecs(['src/renderer/src/stores/worktrees.ts'], specs)).toEqual({
      scope: 'files',
      files: ['23-worktrees.e2e.mjs', '24-board-worktrees.e2e.mjs', '25-worktree-aufraeumen.e2e.mjs']
    })
  })

  it('nimmt eine geänderte Spec-Datei immer selbst mit, eine gelöschte nicht', () => {
    const changed = ['tests/e2e/fake/09-diagnose-und-menue.e2e.mjs', 'tests/e2e/fake/99-geloescht.e2e.mjs']
    expect(affectedSpecs(changed, specs)).toEqual({ scope: 'files', files: ['09-diagnose-und-menue.e2e.mjs'] })
  })

  it('vereint die Specs mehrerer Pfade in der Reihenfolge der Suite', () => {
    const changed = ['src/renderer/src/canvas/flow.ts', 'tests\\e2e\\fake\\01-erster-start.e2e.mjs']
    expect(affectedSpecs(changed, specs)).toEqual({
      scope: 'files',
      files: ['01-erster-start.e2e.mjs', '08-vorschau-und-canvas.e2e.mjs']
    })
  })

  it.each([
    'src/main/index.ts',
    'src/shared/i18n/de/app.ts',
    'src/preload/index.ts',
    'src/renderer/src/stores/view.ts',
    'src/renderer/src/components/ui/ModalDialog.vue',
    'tests/e2e/support/harness.mjs',
    'tests/e2e/fixtures/fixtures.mjs',
    'tests/e2e/fake/support/shared.mjs',
    'tests/fake-claude/install.mjs',
    'tests/fakes/platform.ts',
    'package.json',
    'scripts/unbekannt.mjs'
  ])('fährt bei %s die ganze erste Stufe', (path) => {
    expect(affectedSpecs(['docs/x.md', path, 'src/renderer/src/canvas/flow.ts'], specs)).toEqual({
      scope: 'all',
      path
    })
  })

  it('fährt ohne Treffer den Kern, etwa nur für Dokumente und Unit-Tests', () => {
    const changed = [
      'docs/electron-testing.md',
      '.scratch/technik/issues/202.md',
      'README.md',
      'tests/unit/x.test.ts',
      'scripts/dev/live.mjs'
    ]
    expect(affectedSpecs(changed, specs)).toEqual({ scope: 'core' })
    expect(affectedSpecs([], specs)).toEqual({ scope: 'core' })
  })

  it('kennt zu jedem Anfang in der Zuordnung eine Spec-Datei', () => {
    const missing = AREAS.flatMap(([, prefixes]) => prefixes).filter(
      (prefix) => !specs.some((name) => name.startsWith(prefix))
    )
    expect(missing).toEqual([])
  })
})
