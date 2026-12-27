/** Die Prüfhilfe und das lesbare Ablaufheft müssen bei jedem Schritt dasselbe versprechen. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

export async function checkFlowDocs() {
  const read = (file) => readFile(new URL(file, import.meta.url), 'utf8')
  const doc = await read('../../specs/zielbild/user-flows.md')
  const file = ts.createSourceFile('flows.ts', await read('flows.ts'), ts.ScriptTarget.Latest, true)
  let flows = 0
  let steps = 0
  function visit(node) {
    if (ts.isPropertyAssignment(node) && node.name.getText(file) === 'steps' && ts.isArrayLiteralExpression(node.initializer)) {
      const flow = flows++ === 0 ? 'Start' : 'UC' + (flows - 1)
      const id = node.parent.properties.find((prop) => ts.isPropertyAssignment(prop) && prop.name.getText(file) === 'id')
      assert.equal(id?.initializer.text, flow)
      const list = node.initializer.elements
      const summary = '<summary>' + flow + ' in ' + list.length + ' Schritten prüfen</summary>'
      const block = doc.split(summary)[1]?.split('</details>')[0]
      assert.ok(block, 'Abschnitt fehlt: ' + summary)
      for (const [key, label] of [
        ['relation', 'Was zusammengehört'],
        ['countercheck', 'Gegenprobe']
      ]) {
        const part = node.parent.properties.find((prop) => ts.isPropertyAssignment(prop) && prop.name.getText(file) === key)
        assert.ok(part && block.includes('**' + label + '.** ' + part.initializer.text), flow + ' · ' + label + ' überprüfen')
      }
      for (const [index, call] of list.entries()) {
        assert.ok(ts.isCallExpression(call) && call.expression.getText(file) === 'step')
        const [view, title, goal, hint, outcome] = call.arguments.map((arg) => arg.text)
        assert.ok(
          [view, title, goal, hint, outcome].every((item) => item?.trim()),
          flow + ' enthält eine leere Angabe'
        )
        const expected = index + 1 + '. **' + view + ' · ' + title + '**. ' + goal + '<br/>\n   → ' + outcome
        assert.ok(block.includes(expected), flow + ' weicht ab bei ' + expected)
        steps++
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  assert.equal(flows, 13)
  console.log('Erststart und', flows - 1, 'Abläufe mit insgesamt', steps, 'Aufgaben mit der Anleitung abgeglichen')
}
