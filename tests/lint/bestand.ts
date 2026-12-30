/**
 * Sucht die Stellen zu fünf Regeln aus `docs/architecture.md`, die bis architecture/167 niemand prüfte. Die Listen dazu
 * stehen in `bestand-erlaubt.ts`, der Vergleich in `bestand.test.ts`.
 *
 * Gelesen wird der Syntaxbaum je Datei, ohne Typen; Kommentare und Texte zählen nie. Nicht auffallen: ein Zugriff mit
 * berechnetem Namen (`server['listen']`), eine Uhr, die erst eine andere Datei vergleicht, und ein Name im Profil, der
 * an einen vorher gemerkten Pfad gehängt wird (`const folder = appFiles.file()`, später `join(folder, 'x.json')`).
 */
import { posix } from 'node:path'
import ts from 'typescript'

import { APP_FILES } from '@src/main/ports/app-data'

export interface Source {
  readonly file: string
  readonly text: string
}

const parse = ({ file, text }: Source) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)

/** Besucht jeden Knoten; `hint` spart das Lesen einer Datei, in der die Stelle gar nicht stehen kann. */
function walk(source: Source, hint: RegExp, visit: (node: ts.Node) => void): void {
  if (!hint.test(source.text)) return
  const step = (node: ts.Node): void => {
    visit(node)
    ts.forEachChild(node, step)
  }
  step(parse(source))
}

const isCode = ({ file }: Source) => /\.[cm]?tsx?$/.test(file)
const under =
  (folder: string, ...except: string[]) =>
  (source: Source) =>
    isCode(source) && source.file.startsWith(folder) && !except.some((one) => source.file.startsWith(one))
/** Text einer Stelle in einer Zeile, für Listen und Meldungen. */
const lineOf = (node: ts.Node) => node.getText().replace(/\s+/g, ' ')
const unique = (all: readonly string[]) => [...new Set(all)].sort()

/** Alle Module, die `source` nennt: Import, Export, `import()`, `require()` und Typen aus `import('…')`. */
const modulesOf = ({ text }: Source) =>
  ts.preProcessFile(text, true, true).importedFiles.map(({ fileName }) => fileName)

/** Dateien der Domäne, die aus dem Vertrag importieren, auch nur einen Typ. */
export function domainWithContract(sources: readonly Source[]): readonly string[] {
  const contract = 'src/shared/contract'
  const target = (file: string, module: string) => {
    if (module.startsWith('.')) return posix.join(posix.dirname(file), module)
    return module.startsWith('@shared/') ? module.replace('@shared/', 'src/shared/') : ''
  }
  return unique(
    sources
      .filter(under('src/shared/', `${contract}/`))
      .filter((source) =>
        modulesOf(source).some((module) => {
          const path = target(source.file, module)
          return path === contract || path.startsWith(`${contract}/`)
        })
      )
      .map(({ file }) => file)
  )
}

const CLOCK = /\.now\(|new Date\(\)/
const COMPARES = new Set([
  ts.SyntaxKind.LessThanToken,
  ts.SyntaxKind.LessThanEqualsToken,
  ts.SyntaxKind.GreaterThanToken,
  ts.SyntaxKind.GreaterThanEqualsToken,
  ts.SyntaxKind.PlusToken,
  ts.SyntaxKind.MinusToken
])

/** `Date.now()`, `performance.now()`, `new Date().getTime()` und `+new Date()`. */
function readsClock(node: ts.Node): boolean {
  if (ts.isPrefixUnaryExpression(node)) return /^\+new Date\(\)$/.test(lineOf(node))
  return (
    ts.isCallExpression(node) && /^(Date\.now|performance\.now|new Date\(\)\.(getTime|valueOf))\(\)$/.test(lineOf(node))
  )
}

/** Steht `node` in einem Vergleich oder rechnet jemand damit, etwa für einen Ablauf? */
function decides(node: ts.Node): boolean {
  const { parent } = node
  if (ts.isParenthesizedExpression(parent)) return decides(parent)
  return ts.isBinaryExpression(parent) && COMPARES.has(parent.operatorToken.kind)
}

/** Routen, die mit der Uhr entscheiden, auch über einen Namen (`const now = Date.now()`). Ein Zeitstempel zählt nicht. */
export function routesWithClock(sources: readonly Source[]): readonly string[] {
  return unique(
    sources.filter(under('src/main/ipc/routes/')).flatMap((source) => {
      const names = new Set<string>()
      walk(source, CLOCK, (node) => {
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
          if (readsClock(node.initializer)) names.add(node.name.text)
      })
      let found = false
      walk(source, CLOCK, (node) => {
        const clock = readsClock(node) || (ts.isIdentifier(node) && names.has(node.text))
        if (clock && decides(node)) found = true
      })
      return found ? [source.file] : []
    })
  )
}

/** Eine Angabe zu `listen`: Rückrufe als `…`, von einem Objekt nur, was den Ort nennt. */
function placeOf(given: ts.Expression): string {
  if (ts.isArrowFunction(given) || ts.isFunctionExpression(given)) return '…'
  if (!ts.isObjectLiteralExpression(given)) return lineOf(given)
  const place = given.properties.filter(({ name }) => name && /^(host|port|path)$/.test(lineOf(name)))
  return `{ ${place.map(lineOf).join(', ')} }`
}

/** Jedes `.listen` im Hauptprozess mit seinen Angaben, `Datei → Angaben`; nur weitergereicht ohne Angaben. */
export function listeners(sources: readonly Source[]): readonly string[] {
  return unique(
    sources.filter(under('src/main/')).flatMap((source) => {
      const found: string[] = []
      walk(source, /\blisten\b/, (node) => {
        if (!ts.isPropertyAccessExpression(node) || node.name.text !== 'listen') return
        const call = ts.isCallExpression(node.parent) && node.parent.expression === node ? node.parent : undefined
        found.push(`${source.file} → ${call ? call.arguments.map(placeOf).join(', ') : 'weitergereicht'}`)
      })
      return found
    })
  )
}

const PROCESS_MODULES = /^(node:)?(child_process|worker_threads|cluster)$/

/** Dateien außerhalb der Adapter, die Prozesse oder Threads starten könnten. */
export function processStarters(sources: readonly Source[]): readonly string[] {
  return unique(
    sources.filter(under('src/main/', 'src/main/adapters/')).flatMap((source) => {
      const found = modulesOf(source).filter((module) => PROCESS_MODULES.test(module))
      walk(source, /utilityProcess/, (node) => {
        if (ts.isIdentifier(node) && node.text === 'utilityProcess') found.push('utilityProcess')
      })
      return found.map((name) => `${source.file} → ${name}`)
    })
  )
}

const KNOWN: ReadonlySet<string> = new Set(Object.values(APP_FILES))

/** Der Name, den ein Aufruf im Ordner des Profils anspricht; sonst nichts. */
function profileName(call: ts.CallExpression, file: string): string | undefined {
  const callee = lineOf(call.expression)
  const [first, ...rest] = call.arguments
  const joins =
    /(^|\.)(join|resolve)$/.test(callee) && first && /(\buserData|getPath\('userData'\))$/.test(lineOf(first))
  // Der Zusammenbau reicht `appFiles.file` auch allein weiter; anderswo heißen andere Funktionen `file`.
  const asks = /\bappFiles\??\.file$/.test(callee) || (callee === 'file' && file.startsWith('src/main/app/'))
  const parts = joins ? rest : asks ? call.arguments : []
  return parts.length ? parts.map((one) => (ts.isStringLiteralLike(one) ? one.text : lineOf(one))).join('/') : undefined
}

/** Namen im Profil außerhalb der Adapter und des Ports, `Datei → Name`. */
export function profileNames(sources: readonly Source[]): readonly string[] {
  return unique(
    sources.filter(under('src/main/', 'src/main/adapters/', 'src/main/ports/app-data.ts')).flatMap((source) => {
      const found: string[] = []
      walk(source, /\bfile\b|userData|\.json/, (node) => {
        const name = ts.isCallExpression(node) ? profileName(node, source.file) : undefined
        if (name !== undefined) found.push(name)
        if (ts.isStringLiteralLike(node) && KNOWN.has(node.text)) found.push(node.text)
      })
      return found.map((name) => `${source.file} → ${name}`)
    })
  )
}
