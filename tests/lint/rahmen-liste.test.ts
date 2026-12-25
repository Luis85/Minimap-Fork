// Die Liste für Rahmen und gemeinsam (oberflaechen-architektur/16, 17, A1, A13): Jede gelistete Datei gibt es, eine
// gemeinsame importiert keinen Bereich, und der Rahmen importiert nichts aus einem Bereich, außer was heute schon auf den
// Ausgangslisten je Zielbereich steht. Eine Zeile ohne ihren Import ist ebenso ein Fehler wie ein Import ohne Zeile. Der
// letzte Block prüft die Zonen, mit denen fallow dasselbe im Lauf von scripts/quality/quality.mjs meldet.
import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  FRAME_CONFIG,
  areaFilesOf,
  frameConfig,
  judgeFrameImports,
  readFrameLists
} from '../../scripts/lib/app-frame.mjs'
import { boundaryViolations, probe } from './proben'
import {
  brokenEntries,
  commonIntoArea,
  frameIntoUnlisted,
  readClasses,
  readImports,
  type Imports
} from './rahmen-liste'

const classes = readClasses()
const imports = readImports()
const lists = readFrameLists()
const allowed = [...lists.values()].flat()
/**
 * So viele Zeilen haben die Ausgangslisten heute. Wer eine streicht, senkt die Zahl mit; sie wird nur kleiner. Einzige
 * Ausnahme: `autopilot-template.ts` aus dem Merge von #333 (Entscheidung 80), Ticket 21 streicht die Zeile.
 */
const LINES = 370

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

  it('führt nur Importe, die es noch gibt, und keinen anderen', () => {
    const { exit, message } = judgeFrameImports(frameIntoUnlisted(classes, imports), lists)
    expect(exit, message).toBe(0)
  })

  it('nennt als Fachdatei im Ordner des Rahmens nur Dateien, die dort noch liegen', () => {
    const inFrame = /^src\/renderer\/src\/(components\/(frame|extensions|ui|start|setup|search)|frame)\//
    expect(areaFilesOf(lists).filter((file) => !existsSync(file) || !inFrame.test(file))).toEqual([])
  })

  it('hat genau so viele Zeilen wie festgehalten: Eine neue ist ein Fehler, eine gestrichene senkt die Zahl', () => {
    const advice =
      allowed.length > LINES
        ? 'Die Ausgangslisten werden nur kürzer: die neue Zeile streichen und den Import des Rahmens in den Bereich lösen.'
        : `Zeilen gestrichen: LINES in dieser Datei auf ${allowed.length} senken.`
    expect(allowed.length, advice).toBe(LINES)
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

describe('Der Vergleich mit den Ausgangslisten', () => {
  const terminals = `${renderer('App.vue')} → ${renderer('stores/terminals.ts')}`
  const costs = `${renderer('App.vue')} → ${renderer('components/costs/CostsPage.vue')}`

  it('ist zufrieden, wenn beide gleich sind; eine Fachdatei ohne Pfeil ist kein Import', () => {
    const { exit } = judgeFrameImports([terminals], new Map([['terminal', [renderer('frame/x.ts'), terminals]]]))
    expect(exit).toBe(0)
  })

  it('meldet einen neuen Import ohne Zeile', () => {
    const { exit, added, orphaned, message } = judgeFrameImports(
      [terminals, costs],
      new Map([['terminal', [terminals]]])
    )
    expect({ exit, added, orphaned }).toEqual({ exit: 1, added: [costs], orphaned: [] })
    expect(message).toContain(`Neuer Import des App-Rahmens in einen Bereich (1)`)
    expect(message).toContain(costs)
  })

  it('meldet eine verwaiste Zeile mit der Datei, aus der sie zu streichen ist', () => {
    const { exit, added, message } = judgeFrameImports(
      [terminals],
      new Map([
        ['terminal', [terminals]],
        ['costs', [costs]]
      ])
    )
    expect({ exit, added }).toEqual({ exit: 1, added: [] })
    expect(message).toContain('die Zeile streichen (1)')
    expect(message).toContain(`scripts/quality/app-frame/imports/costs.txt: ${costs}`)
  })

  it('meldet an den echten Listen einen gelösten Import und einen neuen', () => {
    const now = frameIntoUnlisted(classes, imports)
    const [solved] = now
    const { added, orphaned } = judgeFrameImports([...now.slice(1), costs], lists)
    expect({ added, orphaned: orphaned.map(({ line }) => line) }).toEqual({ added: [costs], orphaned: [solved] })
  })
})

describe('Die Zone des Rahmens (fallow, .fallowrc.frame.jsonc)', { timeout: 30_000 }, () => {
  const pages = renderer('components/frame/Probe.vue')
  // Die erste Fachdatei der Listen, nicht eine mit Namen: Ihr Umzug bricht den Test nicht.
  const [areaFile = ''] = areaFilesOf(lists)
  const component = renderer('components/costs/Probe.vue')
  const sources = [
    ...['frame', 'ui', 'start', 'setup', 'search', 'extensions'].map((folder) =>
      renderer(`components/${folder}/Probe.vue`)
    ),
    renderer('App.vue'),
    renderer('frame/probe.ts'),
    renderer('components/dialogs/AskDialog.vue'),
    renderer('components/sessions/BackgroundStatus.vue'),
    view,
    renderer('composables/use-tab-names.ts'),
    areaFile
  ]
  const forbidden: [string, string][] = [
    ...sources.map((from): [string, string] => [from, component]),
    [pages, renderer('sessions/probe.ts')],
    [pages, probe.store],
    [pages, probe.composable],
    [pages, 'src/shared/git/probe.ts'],
    [pages, renderer('components/dialogs/NewSessionDialog.vue')],
    [pages, areaFile]
  ]
  const free: [string, string][] = [
    [pages, view],
    [pages, busy],
    [pages, renderer('util/probe.ts')],
    [pages, renderer('plugins/index.ts')],
    [pages, 'src/shared/plugins/probe.ts'],
    [areaFile, pages],
    [component, pages],
    [component, probe.store]
  ]
  let found: string[] = []

  beforeAll(() => {
    const tree: Record<string, string[]> = {}
    for (const [from, to] of [...forbidden, ...free]) tree[from] = [...(tree[from] ?? []), to]
    found = boundaryViolations(tree, FRAME_CONFIG, frameConfig())
  })

  it.each(forbidden)('meldet %s → %s', (from, to) => {
    expect(found).toContain(`${from} → ${to}`)
  })

  it('meldet nichts sonst: Rahmen, Gemeinsames, Neutrales und Importe eines Bereichs gehen durch', () => {
    expect(found).toEqual(forbidden.map(([from, to]) => `${from} → ${to}`).sort())
  })
})
