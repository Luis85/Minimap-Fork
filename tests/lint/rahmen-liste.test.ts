// Die Liste für Rahmen und gemeinsam (oberflaechen-architektur/16, A13): Jede gelistete Datei gibt es, eine gemeinsame
// importiert keinen Bereich, und der Rahmen importiert keinen Store und kein Composable ohne Klasse, außer was heute
// schon auf den Ausgangslisten je Zielbereich steht.
import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  brokenEntries,
  commonIntoArea,
  frameIntoUnlisted,
  readAllowedImports,
  readClasses,
  readImports,
  type Imports
} from './rahmen-liste'

const classes = readClasses()
const imports = readImports()
const allowed = [...readAllowedImports().values()].flat()

const renderer = (path: string) => `src/renderer/src/${path}`
const view = renderer('stores/view.ts')
const busy = renderer('composables/use-busy.ts')
const sessions = renderer('stores/sessions.ts')
/** Die echten Importe, eine Datei importiert zusätzlich `to`. */
const withImport = (from: string, to: string): Imports =>
  new Map([...imports, [from, [...(imports.get(from) ?? []), to]]])

describe('Liste für Rahmen und gemeinsam (oberflaechen-architektur/16)', () => {
  it('nennt nur Stores, Composables und Dialoge, die es gibt, jede Datei einmal', () => {
    expect(brokenEntries(classes, new Set(imports.keys()))).toEqual([])
  })

  it('nennt aus src/shared nur neutrale Module und Ordner, die es gibt', () => {
    expect(classes.neutralShared.filter((entry) => !existsSync(entry))).toEqual([])
  })

  it('lässt keine gemeinsame Datei einen Bereich importieren', () => {
    expect(commonIntoArea(classes, imports)).toEqual([])
  })

  it('lässt den Rahmen nur gelistete Stores und Composables importieren oder was auf der Ausgangsliste steht', () => {
    expect(frameIntoUnlisted(classes, imports).filter((entry) => !allowed.includes(entry))).toEqual([])
  })

  it('führt jeden Import auf höchstens einer Ausgangsliste', () => {
    expect(allowed.filter((entry, index) => allowed.indexOf(entry) !== index)).toEqual([])
  })
})

describe('Die Prüfung der Liste erkennt', () => {
  it('eine gelistete Datei, die fehlt, doppelt steht oder nicht unter die Liste fällt', () => {
    const missing = renderer('stores/gibt-es-nicht.ts')
    const outside = renderer('frame/layout.ts')
    const broken = { frame: [view, missing, outside], common: [view] }
    expect(brokenEntries(broken, new Set(imports.keys()))).toEqual([missing, outside, view])
  })

  it.each([
    ['einen Store ohne Klasse', sessions],
    ['eine Komponente', renderer('components/sessions/SessionTile.vue')],
    ['einen Dialog ohne Klasse', renderer('components/dialogs/NewSessionDialog.vue')],
    ['ein reines Modul', renderer('sessions/status.ts')],
    ['den Renderer-Teil einer Erweiterung', renderer('plugins/git/index.ts')],
    ['ein Fachmodul aus shared', 'src/shared/workflow/model.ts'],
    ['das Fachmodul der Sessions aus shared', 'src/shared/session.ts'],
    ['den Dialog einer neuen Session aus shared', 'src/shared/new-session.ts'],
    ['ein Fachmodul von Git aus shared', 'src/shared/git/worktrees.ts'],
    ['ein Fachmodul der Konten aus shared', 'src/shared/accounts/instance.ts'],
    ['den Vertrag eines Bereichs aus shared', 'src/shared/contract/workflow-runs.ts']
  ])('eine gemeinsame Datei, die %s eines Bereichs importiert', (_name, target) => {
    expect(commonIntoArea(classes, withImport(busy, target))).toEqual([`${busy} → ${target}`])
  })

  it('eine gemeinsame Datei darf Rahmen, Gemeinsames und Module für alle importieren', () => {
    const free = [
      view,
      renderer('util/latest.ts'),
      renderer('frame/layout.ts'),
      renderer('components/ui/ErrorDetails.vue'),
      'src/shared/settings.ts',
      'src/shared/plugins/define.ts',
      'src/shared/contract/index.ts'
    ]
    for (const target of free) expect(commonIntoArea(classes, withImport(busy, target))).toEqual([])
  })

  it.each([
    'App.vue',
    'components/frame/MainPages.vue',
    'components/start/StartPage.vue',
    'components/dialogs/ConfirmDialog.vue',
    'components/sessions/BackgroundStatus.vue',
    'frame/layout.ts',
    'stores/view.ts',
    'composables/use-tab-names.ts'
  ])('einen neuen Import aus dem Rahmen in einen Store ohne Klasse: %s', (path) => {
    const unlisted = renderer('stores/inbox.ts')
    const found = frameIntoUnlisted(classes, withImport(renderer(path), unlisted))
    expect(found.filter((entry) => !allowed.includes(entry))).toEqual([`${renderer(path)} → ${unlisted}`])
  })
})
