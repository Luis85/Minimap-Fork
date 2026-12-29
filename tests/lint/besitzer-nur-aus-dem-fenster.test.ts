// Der Nutzer als Aufrufer der Agenten-API (`owner`, agenten-zugriff/43) hat kein Token: Wer das Wort im Hauptprozess
// schreibt, könnte jeden Aufruf zu seinem machen. Darum entsteht er nur in der Route eines Fensters, in einer Funktion,
// die niemand sonst rufen kann: Die Route gibt sie nicht heraus und nennt sie nur, um sie zu rufen. Das Tor vergleicht
// ihn nur. In `src/shared` steht das Wort als Typ, dazu im Vergleich von `caller.ts`; ein Wert dort käme als Import in
// den Hauptprozess.
//
// Grenzen: Ein zusammengesetzter Text (`['own', 'er'].join('')`) und eine exportierte Funktion der Route, die das
// Ergebnis von `windowCaller` weitergibt, bleiben unerkannt.
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

const ROUTE = 'src/main/ipc/routes/agent-operations.ts'
const GATE = 'src/main/agent-api/gate.ts'
const CALLER = 'src/shared/agent-api/caller.ts'

/** Hat ein Feld dieses Namens, das nichts mit dem Aufrufer zu tun hat. */
const HANDOFF = 'src/shared/interactions/quick/handoff.ts'
/** Nennt dasselbe Feld in der Liste der lesbaren Felder einer Frage (remote-control/431). */
const OUTLINE = 'src/shared/interactions/outline.ts'

const COMPARISONS = new Set([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken])
const compared = ({ parent }: ts.Node) => ts.isBinaryExpression(parent) && COMPARISONS.has(parent.operatorToken.kind)

/** Alle Knoten unter `root`, für die `wanted` gilt. */
function nodesIn(root: ts.Node, wanted: (node: ts.Node) => boolean): ts.Node[] {
  const found: ts.Node[] = []
  const visit = (node: ts.Node): void => {
    if (wanted(node)) found.push(node)
    ts.forEachChild(node, visit)
  }
  visit(root)
  return found
}

const isExported = (node: ts.FunctionDeclaration) =>
  node.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) === true

/** Die oberste Anweisung der Datei, in der `node` steht: eine Funktion, die sonst nur gerufen wird, nie weitergegeben. */
function inPrivateFunction(node: ts.Node): boolean {
  let top = node
  while (!ts.isSourceFile(top.parent)) top = top.parent
  if (!ts.isFunctionDeclaration(top) || !top.name || isExported(top)) return false
  const { name } = top
  return nodesIn(top.parent, (one) => ts.isIdentifier(one) && one.text === name.text)
    .filter((use) => use !== name)
    .every((use) => ts.isCallExpression(use.parent) && use.parent.expression === use)
}

/** Kein Aufrufer, sondern der Name eines Felds der Übergabe (`fields` in `src/shared/interactions/quick/handoff.ts`). */
const isFieldName = ({ parent }: ts.Node) =>
  ts.isCallExpression(parent) && ts.isIdentifier(parent.expression) && parent.expression.text === 'lineField'

/** Ein Eintrag der Liste `DETAILS`: ein Feldname, den die Gliederung liest. */
function isReadField(node: ts.Node): boolean {
  let list = node.parent
  while (ts.isArrayLiteralExpression(list) || ts.isSpreadElement(list)) list = list.parent
  return ts.isVariableDeclaration(list) && ts.isIdentifier(list.name) && list.name.text === 'DETAILS'
}

/** In `src/shared` ein Typ, der Vergleich in `caller.ts` oder der Name jenes Felds. */
const allowedInShared = (file: string, node: ts.Node) =>
  ts.isLiteralTypeNode(node.parent) ||
  (file === CALLER && compared(node)) ||
  (file === HANDOFF && isFieldName(node)) ||
  (file === OUTLINE && isReadField(node))

/** Die Zeilen von `file`, in denen `'owner'` steht und nicht stehen darf; Kommentare zählen nicht. */
function forbidden(file: string, text: string): number[] {
  const shared = file.startsWith('src/shared/')
  if (!shared && !file.startsWith('src/main/')) return []
  if (!text.includes('owner')) return []
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const found = nodesIn(source, (node) => ts.isStringLiteralLike(node) && node.text === 'owner')
  const [first] = found
  const allowed = shared
    ? (node: ts.Node) => allowedInShared(file, node)
    : (node: ts.Node) =>
        (file === GATE && compared(node)) || (file === ROUTE && node === first && inPrivateFunction(node))
  return found
    .filter((node) => !allowed(node))
    .map((node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1)
}

describe('`owner` entsteht nur in der Route eines Fensters (agenten-zugriff/43)', () => {
  it('kein Modul im Hauptprozess und in src/shared schreibt ihn sonst', () => {
    expect(sources.flatMap(({ file, text }) => forbidden(file, text).map((line) => `${file}:${line}`))).toEqual([])
  })

  it('die Route und das Tor nennen ihn noch, sonst prüft die Regel nichts', () => {
    for (const file of [ROUTE, GATE]) {
      const text = sources.find((source) => source.file === file)?.text ?? ''
      expect(forbidden(`src/main/probe/${file.replaceAll('/', '-')}`, text), file).not.toEqual([])
    }
  })

  it('meldet ein Literal in jeder anderen Datei und im Tor außerhalb eines Vergleichs', () => {
    expect(forbidden('src/main/agent-api/door.ts', "const kind = 'owner'")).toEqual([1])
    expect(forbidden('src/main/agent-api/door.ts', 'const kind = `owner`')).toEqual([1])
    expect(forbidden('src/main/agent-api/door.ts', "if (caller.kind === 'owner') run()")).toEqual([1])
    expect(forbidden(GATE, "const kind = 'owner'")).toEqual([1])
    expect(forbidden(GATE, "if (caller.kind === 'owner') run()")).toEqual([])
    expect(forbidden(GATE, "/** `owner` und 'owner' */\n// 'owner'")).toEqual([])
  })

  it('meldet in der Route eine zweite Stelle, eine exportierte Funktion und eine Stelle außerhalb einer', () => {
    const own = "function windowCaller() {\n  return { kind: 'owner' }\n}\n"
    expect(forbidden(ROUTE, own)).toEqual([])
    expect(forbidden(ROUTE, `${own}const second = { kind: 'owner' }`)).toEqual([4])
    expect(forbidden(ROUTE, `export ${own}`)).toEqual([2])
    expect(forbidden(ROUTE, `${own}export { windowCaller }`)).toEqual([2])
    expect(forbidden(ROUTE, "const windowCaller = () => ({ kind: 'owner' })")).toEqual([1])
  })

  it('meldet in der Route, dass die Funktion unter anderem Namen hinausgeht', () => {
    const own = "function windowCaller() {\n  return { kind: 'owner' }\n}\n"
    expect(forbidden(ROUTE, `${own}const caller = windowCaller()`)).toEqual([])
    for (const leak of [
      'export const leak = windowCaller',
      'export const parts = { windowCaller }',
      'export default windowCaller',
      'const made = windowCaller\nexport { made }',
      'register(windowCaller)'
    ])
      expect(forbidden(ROUTE, `${own}${leak}`), leak).toEqual([2])
  })

  it('meldet in src/shared einen Wert; ein Typ und der Vergleich in caller.ts sind erlaubt', () => {
    expect(forbidden(CALLER, "export const OWNER = 'owner' as const")).toEqual([1])
    expect(forbidden('src/shared/agent-api/kinds.ts', "export const caller = { kind: 'owner' }")).toEqual([1])
    expect(forbidden('src/shared/agent-api/kinds.ts', "export const is = (kind: string) => kind === 'owner'")).toEqual([
      1
    ])
    expect(forbidden('src/shared/agent-api/kinds.ts', "lineField('owner')")).toEqual([1])
    expect(forbidden(HANDOFF, "const kind = 'owner'")).toEqual([1])
    expect(forbidden(OUTLINE, "export const caller = { kind: 'owner' }")).toEqual([1])
    expect(forbidden(OUTLINE, "const DETAILS = ['why', ...['owner']]")).toEqual([])
    expect(forbidden(CALLER, "export type Caller = { kind: 'owner' }\nconst is = kind !== 'owner'")).toEqual([])
    expect(forbidden('src/shared/git/worktree.ts', "type Row = Pick<Worktree, 'path' | 'owner'>")).toEqual([])
  })
})
