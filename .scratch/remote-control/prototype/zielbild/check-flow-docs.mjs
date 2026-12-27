/** Die Prüfhilfe und das lesbare Ablaufheft müssen bei jedem Schritt dasselbe versprechen. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import { viewIds, views } from './map.ts'

/** Vergleicht auch mehrfach gezeichnete Stationen und die fünf Fragen pro Ansicht. */
function checkMap(sitemap, architecture) {
  function compare(matches) {
    const found = new Set()
    for (const [, id, title, stand] of matches) {
      assert.equal(title, views[id]?.name, id + ' · Name')
      assert.equal(stand, views[id]?.stand, id + ' · Stand')
      found.add(id)
    }
    assert.deepEqual(found, new Set(viewIds))
  }
  compare(sitemap.matchAll(/^  ([A-Z]\d)\["\1 · (.+?)<br\/>(heute|geplant)"\]:::\3/gm))
  compare(architecture.matchAll(/^\| \*\*([A-Z]\d) (.+?)\*\* \| (heute|geplant) /gm))
  const desktop = [...sitemap.matchAll(/^\| (R\d) \| /gm)].map(([, id]) => id)
  const expected = [...viewIds, ...desktop]
  const rows = [...architecture.matchAll(/^\| ([A-Z]\d) \| (.+) \|$/gm)]
  assert.deepEqual(rows.map(([, id]) => id).sort(), expected.sort(), 'Ansichten und Schritte am Rechner')
  for (const [, id, row] of rows) {
    const answers = row.split(' | ')
    assert.equal(answers.length, 5, id)
    assert.ok(
      answers.every((value) => value.trim()),
      id + ' · leere Angabe'
    )
  }
  console.log(
    viewIds.length,
    'Ansichten und',
    desktop.length,
    'Stationen am Rechner,',
    rows.length * 5,
    'Zustandsangaben abgeglichen'
  )
}

export async function checkFlowDocs() {
  const read = (file) => readFile(new URL(file, import.meta.url), 'utf8')
  checkMap(await read('../../specs/zielbild/sitemap.md'), await read('../../specs/zielbild/informationsarchitektur.md'))
  const doc = await read('../../specs/zielbild/user-flows.md')
  const product = await read('../../specs/zielbild/produktreview.md')
  const file = ts.createSourceFile('flows.ts', await read('flows.ts'), ts.ScriptTarget.Latest, true)
  let flows = 0
  let steps = 0
  function visit(node) {
    if (ts.isPropertyAssignment(node) && node.name.getText(file) === 'steps' && ts.isArrayLiteralExpression(node.initializer)) {
      const flow = flows++ === 0 ? 'Start' : flows === 14 ? 'Studio' : 'UC' + (flows - 1)
      const id = node.parent.properties.find((prop) => ts.isPropertyAssignment(prop) && prop.name.getText(file) === 'id')
      assert.equal(id?.initializer.text, flow)
      const question = node.parent.properties.find(
        (prop) => ts.isPropertyAssignment(prop) && prop.name.getText(file) === 'question'
      )
      assert.ok(
        question && product.includes('| ' + flow + ' | ' + question.initializer.text + ' |'),
        flow + ' · Prüffrage überprüfen'
      )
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
  assert.equal(flows, 14)
  assert.equal(steps, 115)
  console.log('Erststart, Studio und', flows - 2, 'Abläufe mit insgesamt', steps, 'Aufgaben mit der Anleitung abgeglichen')
  return viewIds
}
