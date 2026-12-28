/**
 * agenten-zugriff/75: Eine neue Fläche muss sich zur Aufnahme melden. Nur ausdrücklich
 * geprüfte Ausnahmen stehen hier. Eine neue Feldart muss in filesOf selbst vorkommen.
 */
import { globSync, readFileSync } from 'node:fs'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { parse } from 'vue/compiler-sfc'
import { fixedSelectors, reportsSurface, unreported } from './aufnahmen-flaechen'

const root = 'src/renderer/src'
const read = (file: string) => readFileSync(`${root}/${file}`, 'utf8')
const script = (text: string) => ts.createSourceFile('probe.ts', text, ts.ScriptTarget.Latest, true)
function all<T extends ts.Node>(node: ts.Node, is: (item: ts.Node) => item is T): T[] {
  const found: T[] = []
  function visit(item: ts.Node) {
    if (is(item)) found.push(item)
    ts.forEachChild(item, visit)
  }
  visit(node)
  return found
}

function kinds(layout: ts.SourceFile) {
  const content = layout.statements.filter(ts.isTypeAliasDeclaration).find((type) => type.name.text === 'Content')
  if (!content || !ts.isUnionTypeNode(content.type)) throw new Error('Content fehlt')
  return content.type.types.map((type) => {
    const kind = all(type, ts.isPropertySignature).find((field) => field.name.getText() === 'kind')
    if (!kind?.type || !ts.isLiteralTypeNode(kind.type) || !ts.isStringLiteral(kind.type.literal))
      throw new Error(type.getText())
    return kind.type.literal.text
  })
}

function fields(store: ts.SourceFile) {
  const files = store.statements.filter(ts.isFunctionDeclaration).find((fn) => fn.name?.text === 'filesOf')
  return files && all(files, ts.isSwitchStatement).find((node) => node.expression.getText() === 'content.kind')
}

function cases(store: ts.SourceFile) {
  const selection = fields(store)
  return (
    selection?.caseBlock.clauses
      .filter(ts.isCaseClause)
      .map(({ expression }) => (ts.isStringLiteral(expression) ? expression.text : expression.getText())) ?? []
  )
}

function exceptions(store: ts.SourceFile, key: string) {
  const declaration = store.statements
    .filter(ts.isVariableStatement)
    .flatMap((node) => [...node.declarationList.declarations])
    .find(({ name }) => name.getText() === key)
  const value = declaration?.initializer
  if (!value || !ts.isArrayLiteralExpression(value)) return
  return value.elements.map((entry) => (ts.isStringLiteral(entry) ? entry.text : entry.getText())).sort()
}

it('erkennt eine neue Feldart trotz Auffangzweig und Erweiterungen einer Ausnahmeliste', () => {
  const layout = script("type Content = { kind: 'file' } | { kind: 'neu' }")
  const store = script(`
    function filesOf(content) {
      // case 'neu':
      switch (content.kind) { case 'file': return [content.path]; default: return [] }
    }
    const COUNTED = ['open', ...more]
  `)
  expect(kinds(layout).filter((kind) => !cases(store).includes(kind))).toEqual(['neu'])
  expect(exceptions(store, 'COUNTED')).toEqual(['...more', 'open'])
})

function includesSurfaceCheck(node: ts.Expression): boolean {
  if (ts.isParenthesizedExpression(node)) return includesSurfaceCheck(node.expression)
  if (ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
    return includesSurfaceCheck(node.left) || includesSurfaceCheck(node.right)
  }
  return node.getText() === 'surfaces.size > 0'
}

function surfacesBlock(store: ts.SourceFile) {
  const shown = all(store, ts.isVariableDeclaration).find((node) => node.name.getText() === 'shown')?.initializer
  if (!shown || !ts.isCallExpression(shown)) return false
  const result = all(shown, ts.isReturnStatement).find((node) => node.parent.parent === shown.arguments[0])?.expression
  if (!result || !ts.isCallExpression(result) || result.expression.getText() !== 'bounded') return false
  const other = result.arguments[1]
  return !!other && includesSurfaceCheck(other)
}

it.each(['false', 'surfaces.size > 1', 'false && surfaces.size > 0', '!(surfaces.size > 0)'])(
  'erkennt eine unwirksame Sperre trotz Zugriff auf surfaces.size bei %s',
  (condition) => {
    const store = script(
      `const shown = computed(() => { const present = surfaces.size > 0; return bounded([], covered || ${condition}) })`
    )
    expect(surfacesBlock(store)).toBe(false)
  }
)

it('behandelt jede Feldart und hält die Ausnahmen für Seiten und Seitenbereiche geschlossen', () => {
  const store = script(read('stores/shown-files.ts'))
  expect(cases(store).sort()).toEqual(kinds(script(read('frame/layout.ts'))).sort())
  expect(exceptions(store, 'COUNTED')).toEqual(['board', 'costs', 'features', 'grid', 'open', 'starting'])
  expect(exceptions(store, 'COUNTED_AREAS')).toEqual(['explorer', 'features'])
  const fallback = fields(store)?.caseBlock.clauses.find(ts.isDefaultClause)
  expect(fallback?.statements.find(ts.isReturnStatement)?.expression?.getText()).toBe('undefined')
  const conditions = all(store, ts.isPrefixUnaryExpression).map((node) => node.getText())
  expect(conditions).toEqual(
    expect.arrayContaining(['!COUNTED.includes(view.view.kind)', '!COUNTED_AREAS.includes(area.value)'])
  )
  const checks = all(store, ts.isCallExpression).map((node) => node.getText())
  expect(checks).toContain('contents.includes(undefined)')
  expect(surfacesBlock(store)).toBe(true)
  const properties = all(store, ts.isPropertyAccessExpression).map((node) => node.getText())
  for (const member of [
    'overlays.covered',
    'drawer.rightExpanded',
    'notices.items.length',
    'notices.stackShown',
    'popovers.visible.value',
    'surfaces.size'
  ])
    expect(properties).toContain(member)
})

it('erfasst auch native Popover unabhängig von ihrem Namen und Menüs hinter beiden Hilfen', () => {
  const store = calls(read('stores/shown-files.ts'))
  expect(store).toContain('popovers.follow')
  expect(store).toContain('popovers.refresh')
  const events = all(script(read('stores/shown-popovers.ts')), ts.isCallExpression)
    .filter((node) => {
      const [target, , , options] = node.arguments
      if (node.expression.getText() !== 'useDomEvent' || target?.getText() !== "'document'") return false
      return (
        options &&
        ts.isObjectLiteralExpression(options) &&
        options.properties.some(
          (field) =>
            ts.isPropertyAssignment(field) &&
            field.name.getText() === 'capture' &&
            field.initializer.kind === ts.SyntaxKind.TrueKeyword
        )
      )
    })
    .map((node) => node.arguments[1]?.getText())
  expect(events).toEqual(expect.arrayContaining(["'beforetoggle'", "'toggle'"]))
  const menu = calls(read('composables/use-popup-menu.ts'))
  expect(menu).toEqual(expect.arrayContaining(['useOverlay', 'usePopupMenu']))
})

it.each([
  'workflow/TicketDetails',
  'sessions/NativeReview',
  'sessions/NativeActivity',
  'sessions/NativeDecision',
  'sessions/NativePopover',
  'sessions/NativeSubmitted',
  'sessions/NativeDraftReferences',
  'sessions/NativeQueueList',
  'preview/DocumentReferences',
  'preview/LinkExcerpt'
])('%s meldet sich auch ohne Menüanker oder geöffnete Dialoge', (path) => {
  const { descriptor } = parse(read('components/' + path + '.vue'))
  expect(all(script(descriptor.scriptSetup?.content ?? ''), ts.isCallExpression).some(reportsSurface)).toBe(true)
})

// Echte Aufrufe, keine Importe, Kommentare oder Beispiele im Text.
function calls(text: string) {
  return all(script(text), ts.isCallExpression).map(({ expression }) => expression.getText())
}

it.each([
  ['Neu.vue', '<section role="menu" />'],
  ['Neu.vue', `<section :role="show ? 'menu' : 'group'" />`],
  ['Neu.vue', '<div role="tooltip" />'],
  ['Neu.vue', '<dialog />'],
  ['Neu.vue', '<Teleport to="body"><Card /></Teleport>'],
  ['NeuePreviewCard.vue', '<section />'],
  ['NeuerHint.vue', '<div />'],
  ['NeueNotice.vue', '<div />'],
  ['NeuesPopover.vue', '<div />'],
  ['Neu.vue', '<NativePopover/><div role="menu" />']
])('verlangt eine Meldung für %s mit %s', (file, template) => {
  const vue = (js: string) => `<script setup lang="ts">\n${js}\n</script><template>${template}</template>`
  expect(unreported(file, vue('// useShownSurface()'))).toHaveLength(1)
  expect(unreported(file, vue('useShownSurface(() => ({}))'))).toEqual([])
})

it('erkennt den Schutz einer Auswahl im Popover und eines Menüs über dem Fenster', () => {
  expect(
    unreported('Picker.vue', '<template><NativePopover><div role="listbox" /></NativePopover></template>')
  ).toEqual([])
  expect(unreported('Menu.vue', '<template><Teleport to="body"><ContextMenu /></Teleport></template>')).toEqual([])
})

// Je Ausnahme genau die geprüfte Fläche. Eine zweite im selben Modul fällt wieder auf.
const reviewed = [
  // Dynamische Rollen von Statusmeldungen und einzelnen Menüeinträgen, je Bindung.
  'canvas/CanvasBanners.vue (role=openBanner.role)',
  'git-bar/GitOutcomeBanner.vue (role=role)',
  'search/FolderSearch.vue (role=hint.role)',
  'sessions/FullConfirmation.vue (role=role)',
  'sessions/FullConfirmation.vue (role=role)',
  'sessions/SessionFilterItem.vue (role=role)',
  'workflow/ConfigSourceLine.vue (role=resultRole)',
  'workflow/TicketNotices.vue (role=noticeRole)',
  // Nur Werkzeuge, ohne Dateinamen oder Inhalte.
  'canvas/CanvasPenPanel.vue (dialog)',
  'frame/SplitDivider.vue (Teleport)',
  'preview/SelectionActions.vue (Teleport)',
  'git-bar/ReviewFileMenu.vue (Name)',
  // Delegiert an das Menü des Explorers, MovePaneDialog und MoveToTabMenu.
  'preview/FilePaneMenu.vue (Name)',
  // Das Startfenster hat keine aufnehmbare Umgebung.
  'start/StartNotices.vue (Name)',
  // In der bereits erfassten Datei montierte Bedienelemente, keine eigenen Vorschaukarten.
  'preview/CodeBlockTools.vue (Teleport)',
  'preview/CodeBlockTools.vue (Teleport)',
  'preview/DiagramTools.vue (Teleport)',
  'preview/ExternalImage.vue (Teleport)',
  'preview/ReviewActions.vue (Teleport)',
  'preview/SectionActions.vue (Teleport)',
  'preview/TableTools.vue (Teleport)',
  'preview/TaskProgress.vue (Teleport)',
  // Bereits erfasste Terminal- und Sessionfelder.
  'sessions/CodeCopy.vue (Teleport)',
  'terminal/ShellTerminal.vue (Teleport)',
  'terminal/TerminalPane.vue (Teleport)',
  // Auswahlen im Dialog oder im bereits erfassten Bereich.
  'search/FolderSearch.vue (listbox)',
  'sessions/LinkSearch.vue (listbox)',
  'sessions/NativeMailTargets.vue (listbox)',
  'workflow/releases/ReleaseTicketSearch.vue (listbox)',
  'workflows/events/EventPicker.vue (listbox)',
  'pull-requests/PrExcerpt.vue (Name)',
  // Statusworte, Zähler und Befehle.
  'agent-inbox/InboxRoleNotice.vue (Name)',
  'interactions/FeatureDecisionsHint.vue (Name)',
  'interactions/TicketDecisionsHint.vue (Name)',
  'preview/DraftNotice.vue (Name)',
  'sessions/NativeActivityNotice.vue (Name)',
  'sessions/NativeHistoryNotice.vue (Name)',
  'sessions/NativeChatNotices.vue (Name)',
  'workflow/TicketNotices.vue (Name)',
  'studio/TicketStudioHint.vue (Name)',
  'terminal/TerminalPasteNotice.vue (Name)',
  'ui/LoadingNotice.vue (Name)',
  'workflow/BoardHint.vue (Name)',
  'worktrees/TicketWorktreeHint.vue (Name)'
]

it('jede weitere schwebende Fläche meldet sich an oder verwendet eine erfasste Hülle', { timeout: 30_000 }, () => {
  const shared = globSync('**/*.css', { cwd: root }).flatMap((file) => fixedSelectors(read(file)))
  // Die Handyseite läuft als eigenes Bündel im Browser des Geräts, nie im Fenster der App: Eine Aufnahme zeigt sie nicht.
  const files = globSync('**/*.vue', { cwd: root }).filter((file) => !/^phone[\\/]/.test(file))
  const results = files.flatMap((file) => {
    const text = read(file)
    return unreported(file.replaceAll('\\', '/').replace(/^components\//, ''), text, shared)
  })
  expect(results.sort()).toEqual([...reviewed].sort())
})

it.each(['<aside style="position: fixed"/>', '<section :role="dynamicRole" />', '<div v-bind:role="layer.role"/>'])(
  'erkennt eine neue feste oder dynamische Fläche %s',
  (template) => {
    expect(unreported('Neu.vue', `<template>${template}</template>`)).toHaveLength(1)
  }
)

it('prüft feste Seitenflächen auch bei einer Regel im Stylesheet', () => {
  expect(
    unreported('Neu.vue', '<template><aside class="card" /></template><style>.card { position: fixed }</style>')
  ).toEqual(['Neu.vue (aside)'])
})

it.each([
  '() => undefined',
  '() => (() => undefined)()',
  '() => { const inner = () => { return {} }; return undefined }',
  '() => { return undefined }',
  '() => visible ? undefined : undefined',
  '() => false ? {} : undefined',
  '() => true ? undefined : {}',
  '() => false && {}',
  '() => { return undefined; return {} }',
  '() => { if (false) return {}; return undefined }',
  '() => { if (visible) return; else return undefined; return {} }',
  '() => { throw new Error(); return {} }',
  '() => {}'
])('zählt eine leere Meldung %s nicht', (read) => {
  expect(
    unreported('Neu.vue', `<script setup>useShownSurface(${read})</script><template><dialog /></template>`)
  ).toHaveLength(1)
})

it('eine Meldung deckt keine zweite unabhängige Fläche', () => {
  const script = '<script setup>useShownSurface(() => open ? {} : undefined)</script>'
  expect(
    unreported('Neu.vue', script + '<template><div role="menu" v-if="open" /><div role="tooltip" /></template>')
  ).toEqual(['Neu.vue (tooltip)'])
})

it('zählt auch getrennte Flächen innerhalb eines Teleports', () => {
  const component =
    '<script setup>useOverlay("menu")</script><template><Teleport to="body"><div role="menu" /><aside style="position:fixed" /></Teleport></template>'
  expect(unreported('Neu.vue', component)).toEqual(['Neu.vue (aside)'])
})

it.each([
  'if (false) useOverlay()',
  'false && useOverlay()',
  'useOverlay("menu", () => false)',
  'useOverlay("menu", () => { return false })',
  'const x = false ? useButtonMenu() : null',
  'if (open) usePopupMenu()'
])('zählt eine nicht sicher ausgeführte Anmeldung nicht: %s', (js) => {
  expect(unreported('Neu.vue', '<script setup>' + js + '</script><template><dialog /></template>')).toEqual([
    'Neu.vue (dialog)'
  ])
})

it('erkennt im Script definierte feste Seitenflächen und unbekannte Stile von außen', () => {
  const setup = "<script setup>const fixedStyle = { position: 'fixed' }</script>"
  expect(unreported('Neu.vue', setup + '<template><aside :style="fixedStyle" /></template>')).toEqual([
    'Neu.vue (aside)'
  ])
  expect(unreported('Neu.vue', '<template><aside v-bind:style="props.style" /></template>')).toEqual([
    'Neu.vue (aside)'
  ])
})

it.each([
  `<template><div :id="'popup'"/></template><style>#popup { position:fixed }</style>`,
  `<script setup>const klass = 'popup'</script><template><div :class="klass"/></template><style>.popup { position:fixed }</style>`,
  '<template><section style="position: fixed"/></template>',
  '<template><div :style="{ position: \'fixed\' }"/></template>',
  '<template><article class="card" /></template><style scoped>.card { position: fixed }</style>',
  '<template><output /></template><style>output { top: 0; position:fixed!important }</style>',
  '<script setup>const box = { position: "fixed" }</script><template><p :style="box"/></template>'
])('erkennt feste Flächen unabhängig von Rolle, Name und Element %s', (text) => {
  expect(unreported('Neu.vue', text)).toHaveLength(1)
})

it('zählt jede Anwendung einer festen CSS-Klasse auch neben einem gemeldeten Menü', () => {
  const script = '<script setup>useOverlay("menu")</script>'
  const template = '<template><button/><ul class="panel" role="menu" /><article class="panel" /></template>'
  expect(unreported('Neu.vue', script + template + '<style>.panel { position:fixed }</style>')).toHaveLength(1)
})

it('prüft auch feste Flächen aus gemeinsamen Stylesheets neben nativen Popovern', () => {
  const shared = fixedSelectors('.popup { position: fixed }')
  expect(
    unreported('Neu.vue', '<template><div class="popup" popover="auto"/><span class="popup"/></template>', shared)
  ).toEqual(['Neu.vue (fixed)'])
})
