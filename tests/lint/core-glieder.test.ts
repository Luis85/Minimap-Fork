/**
 * `core` ist eine benannte Ausnahme von Q8 (erweiterungen/19, Kriterium 7): Kern-Erweiterungen bekommen neben der
 * API v1 Teile des Kerns, die die API nicht deckt (Q21: PTY, Provider-Port, rohes Git, Fenster des Kerns). Damit das
 * nicht unbemerkt wächst, hält `ALLOWED` je Kern-Erweiterung fest, welche Glieder sie nutzen darf, jedes mit Grund.
 *
 * Gelesen werden je Haupt-Teil (`src/main/ipc/plugins/<id>/index.ts`) die Zugriffe auf `core`: `core.<glied>`, unter
 * `ports` je Port (`core.ports.<port>`), auch zerlegt (`const { glied } = core`, `({ core: { glied } })`). Geht
 * `core` als Ganzes weiter (Spread, Argument), zählt jedes Glied der Schnittstelle, die der Teil mit
 * `CoreContext<Name>` erklärt. Ein neues Glied gibt es nur mit Eintrag und Grund hier; 30, 31, 32 und 36 pflegen ihre
 * Einträge, 38 hebt Glieder in die API und baut Einträge ab.
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

interface Allowed {
  readonly member: string
  readonly reason: string
}

const ALLOWED: { readonly [id: string]: readonly Allowed[] } = {
  git: [
    {
      member: 'gitInternals',
      reason: 'Rohe Ports von Git und der Port `Git` (architecture/134); rohes Git schließt Q21 aus.'
    },
    {
      member: 'registry',
      reason: 'Ordner und Seiten der Fenster für Wächter und Prüfung; die API v1 kennt keine Fenster.'
    },
    {
      member: 'system',
      reason: 'Shell und Dialog des Systems (Ordner öffnen, Rückfragen); außerhalb der Gurte von Q6.'
    },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für die Wächter von Branch und Checkout.' },
    { member: 'platform', reason: 'Plattform der App für Pfade und Befehle; Innenleben des Kerns.' },
    {
      member: 'nativeSessions',
      reason:
        'Wer in eine native Session schreibt, bevor Git schreibt (`gitWriterAuthorization`); Innenleben des Kerns.'
    },
    { member: 'pty', reason: 'Befehle der Git-Leiste im PTY; PTY schließt Q21 aus.' },
    {
      member: 'list',
      reason: 'Sessions je Ordner, die einen Worktree nutzen; die API v1 liest Sessions nur als Liste.'
    },
    {
      member: 'reviewProfile',
      reason:
        'Gespeicherte Prüfstände der Dateien eines Worktrees (Port `ReviewProfile`); die API v1 hat nur eigene Einstellungen.'
    },
    { member: 'terminals', reason: 'Terminals eines Worktrees vor dem Entfernen; PTY schließt Q21 aus.' },
    { member: 'sessions', reason: 'Sessions anhalten, bevor ein Worktree geht; Innenleben des Kerns.' },
    { member: 'worktreeHolds', reason: 'Was einen Worktree hält, geteilt mit Worktrees; Innenleben des Kerns.' },
    {
      member: 'setupAllowed',
      reason: 'Regel der Anbieter, ob die Vorbereitung Befehle ausführt (Q34); Provider-Port.'
    },
    { member: 'previews', reason: 'Vorschauen der Dateien im Worktree; Innenleben des Kerns.' }
  ],
  'system-monitor': [
    { member: 'ports.processMetrics', reason: 'Messwerte der Prozesse der App; die API v1 kennt keine Prozesse.' },
    { member: 'ports.systemProcesses', reason: 'Prozesse des Systems; außerhalb der Gurte von Q6.' },
    { member: 'terminals', reason: 'Prozessbäume der PTYs; PTY schließt Q21 aus.' },
    { member: 'registry', reason: 'Fenster und Seiten des Kerns fokussieren; die API v1 kennt keine Fenster.' },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für Abos der Seite; Router-Innenleben.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' }
  ],
  canvas: [
    { member: 'files', reason: 'Dateien des Ordners mit Wächter und Bildern; `api.files` liest nur Text.' },
    { member: 'images', reason: 'Bild-Ressourcen der Seite (`image-resources`); die API v1 hat keine.' },
    { member: 'registry', reason: 'Ordner einer Verbindung (`environmentOf`); die API v1 kennt keine Fenster.' },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für die Wächter je Fenster.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' }
  ],
  worktrees: [
    { member: 'worktrees', reason: 'Worktrees des Kerns anlegen und entfernen; rohes Git schließt Q21 aus.' },
    { member: 'registry', reason: 'Ordner der Fenster, deren Worktrees sie zeigt; die API v1 kennt keine Fenster.' },
    { member: 'system', reason: 'Shell des Systems (Ordner öffnen); außerhalb der Gurte von Q6.' },
    { member: 'worktreeHolds', reason: 'Was einen Worktree hält (Sessions, Vorbereitung); Innenleben des Kerns.' },
    { member: 'git', reason: 'Kennung des Checkouts für `worktrees.*` (architecture/127); der Port `Git` des Kerns.' },
    { member: 'gitFiles', reason: 'Liste der Worktrees aus Git für `worktrees.*`; rohes Git schließt Q21 aus.' }
  ],
  // Die Erweiterungs-Entwicklung (erweiterungen/32): Entwicklermodus, Ausnahme von der Vertrauensfrage.
  'extension-development': [
    {
      member: 'extensionProfile',
      reason:
        'Entwicklungsordner und Grants der Werkzeuge (Port `ExtensionProfile`); die API v1 hat nur eigene Einstellungen.'
    },
    { member: 'appFiles', reason: 'Der Ordner `userData/extensions` der Nutzer-Erweiterungen; Innenleben des Kerns.' },
    { member: 'files', reason: 'Liest `extension.json` im gewählten Ordner, der kein offener Ordner sein muss.' },
    { member: 'platform', reason: 'Pfadregeln der Plattform für den Vergleich der Ordner; Innenleben des Kerns.' },
    { member: 'registry', reason: 'Ob das Fenster einen Ordner zeigt (`here`); die API v1 kennt keine Fenster.' },
    { member: 'system', reason: 'Der Ordnerdialog des Systems; nur er wählt den Entwicklungsordner (Q36).' },
    {
      member: 'userExtensions',
      reason: 'Nach einer Wahl gilt die Ausnahme sofort (`exemptionChanged`); der Lader gehört dem Kern (Q7).'
    },
    { member: 'extensionHost', reason: 'Nach einer Wahl gleicht der Erweiterungs-Host neu ab (`refresh`).' },
    {
      member: 'ports.extensionTools',
      reason: 'Pipe und Dateien für `--mcp-config` der Werkzeuge „extensions“; außerhalb der Gurte von Q6.'
    },
    {
      member: 'extensionToolAnswers',
      reason: 'Die Regeln der Antworten der Werkzeuge (Liste, Aufsicht, Journal); MCP-Prozess und Endpunkt sind Kern.'
    },
    {
      member: 'quitting',
      reason: 'Beim Beenden bleiben die Dateien der Grants (`app-not-running`); nur Abschalten heißt `switched-off`.'
    }
  ],
  'design-studio': [
    {
      member: 'ports.captureStore',
      reason:
        'Ablage der Aufnahmen in den lokalen App-Daten (design-studio/14); die API v1 schreibt keine Dateien der App.'
    },
    {
      member: 'ports.studioTool',
      reason: 'Pipe und Dateien für `--mcp-config` des Werkzeugs `report_result`; außerhalb der Gurte von Q6.'
    },
    {
      member: 'studioProfile',
      reason:
        'Ablage, Zuordnungen und Grants des Studios (Port `StudioProfile`); die API v1 hat nur eigene Einstellungen.'
    },
    {
      member: 'appFiles',
      reason: 'Ordner der App für Aufnahmen und Werkzeug; die API v1 schreibt keine Dateien der App.'
    },
    {
      member: 'files',
      reason: 'Prototypen, Notizen und Übergaben im Ordner mit Schreibregeln; `api.files` liest nur Text.'
    },
    { member: 'watcher', reason: 'Dateiwächter des Kerns für Prototypen und Notizen; `api.files.poll` reicht nicht.' },
    { member: 'registry', reason: 'Ordner und Seite des Fensters je Anfrage; die API v1 kennt keine Fenster.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' },
    {
      member: 'list',
      reason: 'Sessions des Ordners für Zuordnung und Übergabe; die API v1 liest keine Sessions des Kerns.'
    },
    { member: 'terminals', reason: 'Übergabe an eine laufende Session im Terminal; PTY schließt Q21 aus.' },
    { member: 'platform', reason: 'Pfadregeln der Plattform; Innenleben des Kerns.' },
    {
      member: 'cli',
      reason: 'PID einer Session aus `claude agents` für das Werkzeug; Provider-Port schließt Q21 aus.'
    },
    {
      member: 'scopes',
      reason: 'Bereich je Fenster: Prüftab-Freigaben enden mit dem Fenster (S10); die API v1 kennt keine Fenster.'
    },
    {
      member: 'system',
      reason: 'Ordnerdialog des Systems für Designsysteme; die API v1 hat keine Dialoge des Systems.'
    },
    {
      member: 'guests',
      reason:
        'Die Gäste des Kerns (erweiterungen/30): Anmeldung der Quellen, Studio-Tabs und Prüftab; Innenleben des Kerns.'
    },
    { member: 'localTools', reason: 'Das Werkzeug im Prozess für Ollama (G12), solange das Studio läuft.' }
  ],
  inbox: [
    {
      member: 'ports.systemNotice',
      reason: 'Hinweis des Systems; die API v1 hat keine Hinweise außerhalb des Fensters.'
    },
    { member: 'ports.inboxHost', reason: 'Prozess der Zustellung im Hintergrund; außerhalb der Gurte von Q6.' },
    {
      member: 'ports.inboxJournal',
      reason: 'Journal der Inbox auf der Platte; die API v1 schreibt keine Dateien der App.'
    },
    { member: 'ports.autopilotQuestions', reason: 'Fragen des Autopiloten; Innenleben des Workflows.' },
    { member: 'policy', reason: 'Regeln der Anbieter je Ordner; Provider-Port schließt Q21 aus.' },
    {
      member: 'inboxProfile',
      reason:
        'Entwürfe, Ansicht und Zurückgestelltes der Inbox (Port `InboxProfile`); die API v1 hat nur eigene Einstellungen.'
    },
    {
      member: 'reviewProfile',
      reason:
        'Verknüpfungen der Prüfgespräche mit Chats (Port `ReviewProfile`, erweiterungen/27); Innenleben des Workflows.'
    },
    { member: 'appFiles', reason: 'Dateien der App (Journale); die API v1 schreibt keine Dateien der App.' },
    { member: 'files', reason: 'Dateien des Ordners mit Wächter; `api.files` liest nur Text.' },
    { member: 'gitFiles', reason: 'Dateien aus Git lesen; rohes Git schließt Q21 aus.' },
    { member: 'git', reason: 'Der Port `Git` (Inbox, Checkout, architecture/134); rohes Git schließt Q21 aus.' },
    { member: 'watcher', reason: 'Dateiwächter des Kerns; `api.files.poll` reicht für Journale nicht.' },
    { member: 'log', reason: 'Protokoll der App mit Fehlerobjekt; `api.logger` nimmt nur Text.' },
    { member: 'agentProvider', reason: 'Turns der Agenten; Provider-Port schließt Q21 aus.' },
    { member: 'providers', reason: 'Instanzen der Anbieter; Provider-Port schließt Q21 aus.' },
    { member: 'platform', reason: 'Plattform der App für Pfade; Innenleben des Kerns.' },
    { member: 'terminals', reason: 'Leasing und Anhängen von PTYs; PTY schließt Q21 aus.' },
    {
      member: 'sessionTools',
      reason: 'Werkzeugsätze vor dem Fortsetzen auffrischen (Token des Studios); Innenleben des Kerns.'
    },
    { member: 'list', reason: 'Sessions mit Verlauf; die API v1 liest Sessions nur als Liste.' },
    { member: 'registry', reason: 'Fenster und Aufmerksamkeit je Ordner; die API v1 kennt keine Fenster.' },
    { member: 'scopes', reason: 'Bereich je Verbindung (`scopeOf`) für Abos der Seite.' },
    { member: 'tray', reason: 'Der eine Tray der App (ADR 0025); die API v1 hat keinen Tray.' },
    {
      member: 'ports.inboxHttpServer',
      reason: 'Server `/mcp/inbox` am MCP-Endpunkt (mcp-server/05); die API v1 kennt keinen HTTP-Server.'
    },
    {
      member: 'mcpEndpoint',
      reason: 'Einhängen unter `/mcp/inbox` am MCP-Endpunkt des Kerns (mcp-server/05); die API v1 kennt ihn nicht.'
    },
    {
      member: 'settings',
      reason: 'Schalter `mcpServerInbox` des Kerns (mcp-server/05); `api.settings` liest nur eigene Einstellungen.'
    }
  ],
  // Die Pull Requests (native-pull-requests): Datensätze im Ordner, private Rangfolge, GitHub-Abgleich.
  'pull-requests': [
    {
      member: 'git',
      reason: 'Der Port `Git` für Branches, Worktrees und Merge (architecture/134); rohes Git schließt Q21 aus.'
    },
    {
      member: 'files',
      reason: 'Versionierte Datensätze unter `.minimap/pull-requests/` mit Schreibregeln; `api.files` liest nur Text.'
    },
    {
      member: 'prProfile',
      reason: 'Private Rangfolge und Favoriten (Port `PullRequestProfile`); die API v1 hat nur eigene Einstellungen.'
    },
    {
      member: 'workflows',
      reason: 'Läufe des Workflows je Ordner (Port `WorkflowProfile`); Innenleben des Workflows.'
    },
    { member: 'workContexts', reason: 'Arbeitsstände und ihre Zuordnung (M15); Innenleben des Kerns.' },
    {
      member: 'ports.pullRequestGit',
      reason: 'GitHub-Abgleich, Push und Merge über `gh` und Git; außerhalb der Gurte von Q6.'
    },
    { member: 'registry', reason: 'Ordner einer Verbindung (`environmentOf`); die API v1 kennt keine Fenster.' }
  ]
}

/** Steht für `core` als Ganzes ohne Schnittstelle hinter `CoreContext<Name>` in derselben Datei. */
const WHOLE = 'core als Ganzes ohne erklärte Schnittstelle'

/**
 * Die Glieder einer Schnittstelle, auch aus `extends` derselben Datei; unter `ports` je Port, auch über eine
 * Schnittstelle derselben Datei.
 */
function membersOf(
  declaration: ts.InterfaceDeclaration,
  interfaces: ReadonlyMap<string, ts.InterfaceDeclaration>
): readonly string[] {
  const nameOf = (member: ts.TypeElement) => (member.name && ts.isIdentifier(member.name) ? member.name.text : '')
  const nested = (type: ts.TypeNode | undefined): readonly ts.TypeElement[] => {
    if (type && ts.isTypeLiteralNode(type)) return type.members
    if (type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName))
      return interfaces.get(type.typeName.text)?.members ?? []
    return []
  }
  const inherited = (declaration.heritageClauses ?? []).flatMap((clause) =>
    clause.types.flatMap((type) => {
      const base = ts.isIdentifier(type.expression) ? interfaces.get(type.expression.text) : undefined
      // Aus einer anderen Datei nicht zu lesen: Dann gilt `core` als Ganzes ohne Grenze.
      return base ? membersOf(base, interfaces) : [WHOLE]
    })
  )
  const own = declaration.members.flatMap((member) => {
    const name = nameOf(member)
    if (name !== 'ports' || !ts.isPropertySignature(member)) return [name]
    return nested(member.type).map((port) => `ports.${nameOf(port)}`)
  })
  return [...new Set([...inherited, ...own])]
}

/** Die Glieder der Schnittstelle, die der Teil mit `CoreContext<Name>` erklärt; für `core` als Ganzes. */
function declaredMembers(file: ts.SourceFile): readonly string[] {
  const interfaces = new Map(
    file.statements.filter(ts.isInterfaceDeclaration).map((declaration) => [declaration.name.text, declaration])
  )
  const names: string[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isTypeReferenceNode(node) && ts.isIdentifier(node.typeName) && node.typeName.text === 'CoreContext') {
      const [first] = node.typeArguments ?? []
      if (first && ts.isTypeReferenceNode(first) && ts.isIdentifier(first.typeName)) names.push(first.typeName.text)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return names.flatMap((name) => {
    const declaration = interfaces.get(name)
    return declaration ? membersOf(declaration, interfaces) : []
  })
}

/** Die Namen in einem Muster wie `{ glied, ports: { port } }`; `ports` zerlegt je Port. */
function patternMembers(pattern: ts.ObjectBindingPattern, all: () => readonly string[]): readonly string[] {
  return pattern.elements.flatMap((element) => {
    const key = element.propertyName ?? element.name
    const name = ts.isIdentifier(key) ? key.text : ''
    if (element.dotDotDotToken) return all()
    if (name === 'ports' && ts.isObjectBindingPattern(element.name))
      return patternMembers(element.name, all).map((port) => `ports.${port}`)
    if (name === 'ports') return all().filter((member) => member.startsWith('ports.'))
    return [name]
  })
}

/** Was ein Zugriff auf `core` an `node` nutzt: ein Glied, ein Port oder, als Ganzes, alles Erklärte. */
function accessAt(node: ts.Expression, all: () => readonly string[]): readonly string[] {
  const parent = node.parent
  if (ts.isPropertyAccessExpression(parent) && parent.expression === node) {
    const name = parent.name.text
    if (name !== 'ports') return [name]
    const port = parent.parent
    if (ts.isPropertyAccessExpression(port) && port.expression === parent) return [`ports.${port.name.text}`]
    return all().filter((member) => member.startsWith('ports.'))
  }
  if (ts.isVariableDeclaration(parent) && parent.initializer === node && ts.isObjectBindingPattern(parent.name))
    return patternMembers(parent.name, all)
  return all()
}

/** Die Stellen, an denen ein Name nur erklärt wird (Parameter, Zerlegen, Eigenschaft), kein Zugriff. */
const DECLARING: readonly ((parent: ts.Node, node: ts.Identifier) => boolean)[] = [
  (parent, node) => ts.isParameter(parent) && parent.name === node,
  (parent, node) => ts.isBindingElement(parent) && (parent.name === node || parent.propertyName === node),
  (parent, node) => ts.isPropertyAccessExpression(parent) && parent.name === node,
  (parent, node) => ts.isPropertyAssignment(parent) && parent.name === node,
  (parent, node) => ts.isPropertySignature(parent) && parent.name === node
]

/** Ist `node` die Stelle, an der ein Name nur erklärt wird, kein Zugriff? */
const declares = (node: ts.Identifier): boolean => DECLARING.some((is) => is(node.parent, node))

/** Der erste Parameter jeder Funktion unter `idle` (`idle: { ownSessions: (core) => … }`): Er ist `core`. */
function idleParameters(file: ts.SourceFile): readonly ts.ParameterDeclaration[] {
  const found: ts.ParameterDeclaration[] = []
  const visit = (node: ts.Node): void => {
    if (
      ts.isPropertyAssignment(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'idle' &&
      ts.isObjectLiteralExpression(node.initializer)
    )
      for (const entry of node.initializer.properties) {
        const fn = ts.isPropertyAssignment(entry) ? entry.initializer : entry
        const first = ts.isFunctionLike(fn) ? fn.parameters[0] : undefined
        if (first) found.push(first)
      }
    ts.forEachChild(node, visit)
  }
  visit(file)
  return found
}

/** Die Namen, unter denen `core` im Teil steht: `core`, jeder umbenannte (`{ core: c }`) und der unter `idle`. */
function coreNames(file: ts.SourceFile): ReadonlySet<string> {
  const names = new Set(['core'])
  for (const parameter of idleParameters(file)) if (ts.isIdentifier(parameter.name)) names.add(parameter.name.text)
  const visit = (node: ts.Node): void => {
    if (
      ts.isBindingElement(node) &&
      node.propertyName &&
      ts.isIdentifier(node.propertyName) &&
      node.propertyName.text === 'core' &&
      ts.isIdentifier(node.name)
    )
      names.add(node.name.text)
    ts.forEachChild(node, visit)
  }
  visit(file)
  return names
}

/** `({ core: { glied } })`: `core` schon im Parameter zerlegt; die Glieder dort. */
function destructuredCore(node: ts.Node, all: () => readonly string[]): readonly string[] {
  if (!ts.isBindingElement(node)) return []
  const key = node.propertyName ?? node.name
  return ts.isIdentifier(key) && key.text === 'core' && ts.isObjectBindingPattern(node.name)
    ? patternMembers(node.name, all)
    : []
}

/** `context.core` oder einer der Namen `names` von `core`, wo er gelesen wird; die Glieder dort. */
function readCore(node: ts.Node, names: ReadonlySet<string>, all: () => readonly string[]): readonly string[] {
  if (ts.isPropertyAccessExpression(node) && node.name.text === 'core') return accessAt(node, all)
  if (ts.isIdentifier(node) && names.has(node.text) && !declares(node)) return accessAt(node, all)
  return []
}

/** Die Glieder von `core`, die der Haupt-Teil in `source` nutzt. */
function coreMembers(source: string): readonly string[] {
  const file = ts.createSourceFile('index.ts', source, ts.ScriptTarget.Latest, true)
  const names = coreNames(file)
  // Ohne erklärte Schnittstelle ist `core` als Ganzes nicht zu begrenzen: ein Glied, das nie erlaubt ist.
  const all = () => {
    const declared = declaredMembers(file)
    return declared.length > 0 ? declared : [WHOLE]
  }
  const used: string[] = []
  // `idle: { ownSessions: ({ ports }) => … }`: zerlegt schon im Parameter.
  for (const parameter of idleParameters(file))
    if (ts.isObjectBindingPattern(parameter.name)) used.push(...patternMembers(parameter.name, all))
  const visit = (node: ts.Node): void => {
    used.push(...destructuredCore(node, all), ...readCore(node, names, all))
    ts.forEachChild(node, visit)
  }
  visit(file)
  return [...new Set(used)]
}

/** Was in `members` nicht erlaubt ist, und was erlaubt, aber nicht genutzt ist. */
function check(id: string, members: readonly string[]) {
  const allowed = ALLOWED[id] ?? []
  return {
    forbidden: members.filter((member) => !allowed.some((one) => one.member === member)),
    unused: allowed.filter((one) => !members.includes(one.member)).map(({ member }) => member)
  }
}

const ids = Object.keys(ALLOWED)
const read = (id: string) => readFileSync(resolve(`src/main/ipc/plugins/${id}/index.ts`), 'utf8')

describe('Glieder von core je Kern-Erweiterung (erweiterungen/19)', () => {
  it.each(ids)('%s nutzt nur erlaubte Glieder, und jedes erlaubte wird genutzt', (id) => {
    const members = coreMembers(read(id))
    expect(members.length).toBeGreaterThan(0)
    expect(check(id, members)).toEqual({ forbidden: [], unused: [] })
  })

  it('jeder Eintrag hat einen Grund', () => {
    const empty = Object.entries(ALLOWED).flatMap(([id, list]) =>
      list.filter(({ reason }) => reason.trim().length < 10).map(({ member }) => `${id}:${member}`)
    )
    expect(empty).toEqual([])
  })

  it('ein Glied, das nicht erlaubt ist, lässt die Prüfung scheitern: Zugriff, Zerlegen und Ganzes (Probe)', () => {
    const access = `
      export const probe = defineMainPlugin(plugin, {
        provides: ({ core }: CoreContext<ProbeCore>) => core.ports.pty.spawn(core.shell),
        routes: (router, { core }) => ({ probe: route(router, core.registry, core.ports.processMetrics) })
      })
    `
    expect(check('system-monitor', coreMembers(access)).forbidden).toEqual(['ports.pty', 'shell'])
    const destructured = `
      export const probe = defineMainPlugin(plugin, {
        routes: (router, { core: { registry, gitCli } }: CoreContext<ProbeCore>) => ({ probe: route(registry, gitCli) })
      })
    `
    expect(check('system-monitor', coreMembers(destructured)).forbidden).toEqual(['gitCli'])
    const whole = `
      interface ProbeCore { ports: { processMetrics: unknown; pty: unknown }; registry: unknown }
      export const probe = defineMainPlugin(plugin, {
        provides: (context: CoreContext<ProbeCore>) => build({ ...context.core })
      })
    `
    expect(check('system-monitor', coreMembers(whole)).forbidden).toEqual(['ports.pty'])
    const undeclared = `
      export const probe = defineMainPlugin(plugin, {
        provides: (context: CoreContext<Fremd>) => build(context.core)
      })
    `
    expect(check('system-monitor', coreMembers(undeclared)).forbidden).toEqual([WHOLE])
  })

  it('umbenannt zerlegt (`{ core: c }`) zählt jeder Zugriff über den neuen Namen (Probe)', () => {
    const renamed = `
      export const probe = defineMainPlugin(plugin, {
        routes: (router, { core: c }: CoreContext<ProbeCore>) => ({ probe: route(c.registry, c.ports.pty) })
      })
    `
    expect(check('system-monitor', coreMembers(renamed)).forbidden).toEqual(['ports.pty'])
    const inBody = `
      export const probe = defineMainPlugin(plugin, {
        provides: (context: CoreContext<ProbeCore>) => {
          const { core: kern } = context
          return kern.shell
        }
      })
    `
    expect(check('system-monitor', coreMembers(inBody)).forbidden).toEqual(['shell'])
  })

  it('unter idle ist der erste Parameter jeder Funktion core, auch umbenannt oder zerlegt (Probe)', () => {
    const renamed = `
      export const probe = defineMainPlugin(plugin, {
        idle: { ownSessions: (kern) => kern.ports.pty }
      })
    `
    expect(check('system-monitor', coreMembers(renamed)).forbidden).toEqual(['ports.pty'])
    const destructured = `
      export const probe = defineMainPlugin(plugin, {
        idle: { ownSessions: ({ shell }) => shell }
      })
    `
    expect(check('system-monitor', coreMembers(destructured)).forbidden).toEqual(['shell'])
  })

  it('als Ganzes zählen auch die Glieder aus extends der Schnittstelle; aus einer fremden Datei ist es unbegrenzt (Probe)', () => {
    const extended = `
      interface Basis { shell: unknown }
      interface ProbeCore extends Basis { registry: unknown }
      export const probe = defineMainPlugin(plugin, {
        provides: (context: CoreContext<ProbeCore>) => build(context.core)
      })
    `
    expect(check('system-monitor', coreMembers(extended)).forbidden).toEqual(['shell'])
    const foreign = `
      interface ProbeCore extends Fremd { registry: unknown }
      export const probe = defineMainPlugin(plugin, {
        provides: (context: CoreContext<ProbeCore>) => build(context.core)
      })
    `
    expect(check('system-monitor', coreMembers(foreign)).forbidden).toEqual([WHOLE])
  })

  it('jede Kern-Erweiterung mit Haupt-Teil steht in der Liste', () => {
    const listed = readFileSync(resolve('src/main/ipc/plugins/index.ts'), 'utf8')
    const parts = [...listed.matchAll(/\w+Main \} from '\.\/([a-z-]+)'/g)].map(([, id]) => id)
    expect(parts.sort()).toEqual([...ids].sort())
  })
})
