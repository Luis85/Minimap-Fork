/**
 * agenten-zugriff/75: Eine neue Fläche muss sich zur Aufnahme melden. Nur ausdrücklich
 * geprüfte Ausnahmen stehen hier. Eine neue Feldart muss in filesOf selbst vorkommen.
 */
import { globSync, readFileSync } from 'node:fs'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { parse } from 'vue/compiler-sfc'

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

it('behandelt jede Feldart und hält die Ausnahmen für Seiten und Seitenbereiche geschlossen', () => {
  const store = script(read('stores/shown-files.ts'))
  expect(cases(store).sort()).toEqual(kinds(script(read('frame/layout.ts'))).sort())
  expect(exceptions(store, 'COUNTED')).toEqual(['board', 'costs', 'features', 'grid', 'open', 'review', 'starting'])
  expect(exceptions(store, 'COUNTED_AREAS')).toEqual(['explorer', 'features'])
  const fallback = fields(store)?.caseBlock.clauses.find(ts.isDefaultClause)
  expect(fallback?.statements.find(ts.isReturnStatement)?.expression?.getText()).toBe('undefined')
  const conditions = all(store, ts.isPrefixUnaryExpression).map((node) => node.getText())
  expect(conditions).toEqual(
    expect.arrayContaining(['!COUNTED.includes(view.view.kind)', '!COUNTED_AREAS.includes(area.value)'])
  )
  const checks = all(store, ts.isCallExpression).map((node) => node.getText())
  expect(checks).toContain('contents.includes(undefined)')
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
  'sessions/NativePopover',
  'sessions/NativeSubmitted',
  'sessions/NativeDraftReferences',
  'sessions/NativeQueueList',
  'preview/DocumentReferences',
  'preview/LinkExcerpt'
])('%s meldet sich auch ohne Menüanker oder geöffnete Dialoge', (path) => {
  const { descriptor } = parse(read('components/' + path + '.vue'))
  expect(calls(descriptor.scriptSetup?.content ?? '')).toContain('useShownSurface')
})

// Echte Aufrufe, keine Importe, Kommentare oder Beispiele im Text.
function calls(text: string) {
  return all(script(text), ts.isCallExpression).map(({ expression }) => expression.getText())
}

type Template = NonNullable<ReturnType<typeof parse>['descriptor']['template']>
type Child = NonNullable<Template['ast']>['children'][number]
type Element = Extract<Child, { type: 1 }>
const named = /(?:Menu|Popover|Tooltip|Tip|Hint|Notices?|Toast|PreviewCard|HoverCard|Excerpt)\.vue$/i
const role = /^(menu|listbox|dialog|tooltip)$/
const layers = new Set(['useOverlay', 'usePopupMenu', 'useButtonMenu', 'useShownSurface'])
const wrappers = new Set(['ModalDialog', 'NativePopover', 'SearchDialog', 'ContextMenu'])
const delegates = new Set([
  ...wrappers,
  'MovePaneDialog',
  'SandboxRemoveDialog',
  'TemplatePicker',
  'LinkTicketDialog',
  'DocumentHistory',
  'DocumentComparison'
])

function surface(node: Element) {
  if (node.tag.toLowerCase() === 'dialog') return 'dialog'
  if (node.tag.toLowerCase() === 'teleport') {
    const children = node.children.filter((child) => child.type !== 3)
    if (!children.length || children.some((child) => child.type !== 1 || !delegates.has(child.tag))) return 'Teleport'
  }
  for (const prop of node.props) {
    if (prop.type === 6 && prop.name === 'role' && role.test(prop.value?.content ?? '')) return prop.value?.content
    if (
      prop.type === 7 &&
      prop.arg?.loc.source === 'role' &&
      /\b(menu|listbox|dialog|tooltip)\b/.test(prop.exp?.loc.source ?? '')
    )
      return 'role'
  }
}

/** Ein Dialog schützt seine Kinder, nicht ein Menü daneben. Native Popover erfasst das Fenster zentral. */
function unreported(path: string, text: string) {
  const { descriptor, errors } = parse(text, { filename: path })
  if (errors.length) throw new Error(`${path}: ${String(errors[0])}`)
  const setup = descriptor.scriptSetup?.content ?? ''
  if (calls(setup).some((call) => layers.has(call))) return []
  const findings: string[] = []
  let delegated = false
  function visit(node: Child) {
    if (node.type !== 1) return
    if (wrappers.has(node.tag)) {
      delegated = true
      return
    }
    const issue = surface(node)
    if (issue) findings.push(issue)
    node.children.forEach(visit)
  }
  descriptor.template?.ast?.children.forEach(visit)
  if (named.test(path) && !delegated && !findings.length) findings.push('Name')
  return findings.map((kind) => `${path} (${kind})`)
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
  expect(unreported(file, vue('useShownSurface()'))).toEqual([])
})

it('erkennt den Schutz einer Auswahl im Popover und eines Menüs über dem Fenster', () => {
  expect(
    unreported('Picker.vue', '<template><NativePopover><div role="listbox" /></NativePopover></template>')
  ).toEqual([])
  expect(unreported('Menu.vue', '<template><Teleport to="body"><ContextMenu /></Teleport></template>')).toEqual([])
})

// Je Ausnahme genau die geprüfte Fläche. Eine zweite im selben Modul fällt wieder auf.
const reviewed = [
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
  'sessions/NativeCodeCopy.vue (Teleport)',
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
  const files = globSync('**/*.vue', { cwd: root })
  const results = files.flatMap((file) => {
    const text = read(file)
    if (
      !named.test(file) &&
      !/<(?:dialog|teleport)\b|:role\s*=|\brole\s*=\s*["'](?:dialog|menu|tooltip|listbox)["']/i.test(text)
    )
      return []
    return unreported(file.replaceAll('\\', '/').replace(/^components\//, ''), text)
  })
  expect(results.sort()).toEqual([...reviewed].sort())
})
