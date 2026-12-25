// Der Nutzer als Aufrufer der Agenten-API (`owner`, agenten-zugriff/43) hat kein Token: Wer das Wort im Hauptprozess
// schreibt, könnte jeden Aufruf zu seinem machen. Darum entsteht er nur in der Route eines Fensters, in einer Funktion,
// die niemand sonst rufen kann; das Tor vergleicht ihn nur.
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { sources } from './quellen'

const ROUTE = 'src/main/ipc/routes/agent-operations.ts'
const GATE = 'src/main/agent-api/gate.ts'

const COMPARISONS = new Set([ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken])
const compared = ({ parent }: ts.Node) => ts.isBinaryExpression(parent) && COMPARISONS.has(parent.operatorToken.kind)

/** Die oberste Anweisung der Datei, in der `node` steht: eine Funktion, die sie nicht herausgibt. */
function inPrivateFunction(node: ts.Node): boolean {
  let top = node
  while (!ts.isSourceFile(top.parent)) top = top.parent
  return (
    ts.isFunctionDeclaration(top) &&
    !top.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) &&
    !new RegExp(`export\\s*\\{[^}]*\\b${top.name?.text}\\b`).test(top.getSourceFile().text)
  )
}

/** Die Zeilen von `file`, in denen `'owner'` steht und nicht stehen darf; Kommentare zählen nicht. */
function forbidden(file: string, text: string): number[] {
  if (!file.startsWith('src/main/')) return []
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const found: ts.Node[] = []
  const visit = (node: ts.Node): void => {
    if (ts.isStringLiteralLike(node) && node.text === 'owner') found.push(node)
    ts.forEachChild(node, visit)
  }
  visit(source)
  const [first] = found
  const allowed = (node: ts.Node) =>
    (file === GATE && compared(node)) || (file === ROUTE && node === first && inPrivateFunction(node))
  return found
    .filter((node) => !allowed(node))
    .map((node) => source.getLineAndCharacterOfPosition(node.getStart()).line + 1)
}

describe('`owner` entsteht nur in der Route eines Fensters (agenten-zugriff/43)', () => {
  it('kein Modul im Hauptprozess schreibt ihn sonst', () => {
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
})
