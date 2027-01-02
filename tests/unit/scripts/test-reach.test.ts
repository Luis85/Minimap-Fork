// Wie viele Unit-Tests eine Änderung trifft, aus den Importen im Text gelesen (testarchitektur/131).
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { draftTestParts } from '../../../scripts/lib/draft-tests.mjs'
import { gitIn } from '../../../scripts/lib/git-in.mjs'
import { codeSources, reachedTests } from '../../../scripts/lib/test-reach.mjs'

const sources = [
  { path: 'src/main/store.ts', text: 'export const store = 1' },
  { path: 'src/main/list/index.ts', text: "export {\n  store\n} from '../store'" },
  { path: 'src/main/lazy.ts', text: "const load = () => import('@src/main/list')" },
  { path: 'src/main/types.ts', text: "import type { Store } from './store'" },
  { path: 'src/renderer/src/Card.vue', text: "<script setup>import { store } from '@src/main/store'</script>" },
  { path: 'tests/unit/main/list.test.ts', text: "import { store } from '@src/main/list'" },
  { path: 'tests/unit/main/lazy.test.ts', text: "import '@src/main/lazy'" },
  { path: 'tests/unit/main/types.test.ts', text: "import { a } from '@src/main/types'" },
  { path: 'tests/unit/Card.test.ts', text: "import Card from '@src/renderer/src/Card.vue'" },
  { path: 'tests/lint/rule.test.ts', text: "import { store } from '@src/main/store'" }
]

describe('reachedTests', () => {
  it('folgt Importen über Kürzel, Ordner, Komponenten und dynamische Importe bis zu den Unit-Tests', () => {
    expect(reachedTests(['src/main/store.ts'], sources)).toEqual([
      'tests/unit/main/list.test.ts',
      'tests/unit/main/lazy.test.ts',
      'tests/unit/Card.test.ts'
    ])
  })

  it('zählt einen geänderten Test selbst und endet auch bei einem Kreis', () => {
    const circle = [
      { path: 'src/main/a.ts', text: "import './b'" },
      { path: 'src/main/b.ts', text: "import './a'" },
      { path: 'tests/unit/a.test.ts', text: "import '@src/main/a'" }
    ]
    expect(reachedTests(['src/main/b.ts'], circle)).toEqual(['tests/unit/a.test.ts'])
    expect(reachedTests(['tests/unit/a.test.ts'], circle)).toEqual(['tests/unit/a.test.ts'])
  })
})

describe('am Code dieses Repositorys', () => {
  const root = resolve(import.meta.dirname, '../../..')
  const code = codeSources(gitIn(root), root)

  // Fork #60: wenige Dateien, aber rund 1.090 erreichte Tests; mit einem Teil riss er die 20 Minuten.
  const MIDDLE = [
    'src/main/adapters/app-data/index.ts',
    'src/main/adapters/app-data/json-file.ts',
    'src/main/adapters/app-data/profile.ts',
    'src/main/ports/app-data.ts',
    'src/main/ports/session-file.ts',
    'src/main/sessions/session-register.ts',
    'tests/e2e/support/main-pauses.mjs',
    'tests/lint/schreibwege.test.ts'
  ]

  it('teilt einen mittleren Entwurf wie Fork #60 und lässt einen kleinen auf einem Runner', () => {
    expect(code).not.toBeNull()
    // Nur mehr als einer: Die genaue Zahl wächst mit dem Code; die Schwelle prüft draft-tests.test.ts.
    expect(draftTestParts(MIDDLE, code)).toBeGreaterThan(1)
    expect(draftTestParts(['src/main/git/index.ts', 'docs/git.md'], code)).toBe(1)
  })

  it('belegt für Texte der Oberfläche, die fast jeder Test lädt, die meisten Teile', () => {
    expect(draftTestParts(['src/shared/i18n/de/index.ts'], code)).toBe(4)
  })
})
