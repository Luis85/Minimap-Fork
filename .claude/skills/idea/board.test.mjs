import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { parse } from 'yaml'
import { board } from './board.mjs'

// Der Kopf der spec.md in den Formen aus workflow-board/92: `epic` kommt richtig hinein, oder nichts ändert sich.

const farm = '{"epics":[{"id":"farm","title":"Farm"}]}'
const body = '\n# A\n'

function project(t, head, workflow = farm) {
  const dir = mkdtempSync(join(tmpdir(), 'minimap-idee-kopf-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  mkdirSync(join(dir, '.minimap'))
  mkdirSync(join(dir, '.scratch/a'), { recursive: true })
  writeFileSync(join(dir, '.minimap/workflow.json'), workflow)
  writeFileSync(join(dir, '.scratch/a/spec.md'), head)
  return dir
}
const spec = (dir) => readFileSync(join(dir, '.scratch/a/spec.md'), 'utf8')
const apply = (dir, plan) => {
  for (const edit of board(dir, { feature: 'a', ...plan }).edits) edit()
}
const headOf = (text) => parse(text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n/)[1])
const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((one) => one.isFile())
    .map((one) => join(one.parentPath, one.name))
    .map((file) => [file, readFileSync(file, 'utf8')])

const heads = [
  ['wie Minimap ihn schreibt', 'title: A\neigen: 1', 'epic: "farm"\ntitle: A\neigen: 1'],
  ['Klammern auf einer Zeile', '{ title: A, eigen: 1 }', '{ epic: "farm", title: A, eigen: 1 }'],
  ['Klammern auf mehreren', '{\ntitle: A,\neigen: 1\n}', '{\nepic: "farm",\ntitle: A,\neigen: 1\n}'],
  ['Klammern, eingerückt', '{\n  "title": "A"\n}', '{\n  epic: "farm",\n  "title": "A"\n}'],
  ['Klammern hinter einem Kommentar', '# K {\n{ title: A }', '# K {\n{ epic: "farm", title: A }'],
  ['leere Klammern', '{}', '{ epic: "farm" }'],
  ['eingerückt', '  title: A\n  eigen: 1', '  epic: "farm"\n  title: A\n  eigen: 1'],
  ['eingerückt hinter einem Kommentar', '# K\n\n  title: A', '  epic: "farm"\n# K\n\n  title: A'],
  ['Blocktext', 'text: |\n  Zeile 1\n\n  Zeile 2\ntitle: A', 'epic: "farm"\ntext: |\n  Zeile 1\n\n  Zeile 2\ntitle: A']
]

for (const [name, before, after] of heads) {
  test('Epic zuordnen, Kopf ' + name, (t) => {
    for (const [eol, bom] of [
      ['\n', ''],
      ['\r\n', ''],
      ['\n', '\uFEFF']
    ]) {
      const text = (head) => bom + ('---\n' + head + '\n---\n' + body).replaceAll('\n', eol)
      const dir = project(t, text(before))
      const data = headOf(spec(dir))
      apply(dir, { epic: 'farm' })
      assert.equal(spec(dir), text(after))
      assert.deepEqual(headOf(spec(dir)), { ...data, epic: 'farm' })
      // Ein zweiter Aufruf liest das Epic und schreibt nichts mehr.
      assert.equal(board(dir, { feature: 'a', epic: 'farm' }).edits.length, 0)
    }
  })
}

for (const [name, head, reason] of [
  ['kein gültiges YAML', '{ title: A }\neigen: 1', /\.scratch\/a\/spec\.md: Der Kopf ist kein gültiges YAML/],
  ['eine Liste statt Feldern', '- title', /\.scratch\/a\/spec\.md: /],
  ['ein Epic, das kein Name ist', 'title: A\nepic:\n  - farm', /\.scratch\/a\/spec\.md: /],
  ['ein leeres Epic', 'title: A\nepic:', /\.scratch\/a\/spec\.md: /]
]) {
  test('Lehnt ab und ändert nichts, auch nicht für ein neues Epic und Tickets: ' + name, (t) => {
    const dir = project(t, '---\n' + head + '\n---\n' + body)
    const before = files(dir)
    const create = { type: 'task', title: 'T', description: 'D', criteria: ['K'] }
    assert.throws(
      () =>
        apply(dir, {
          newEpic: { id: 'neu', title: 'Neu', description: 'Neues Epic' },
          tickets: [{ file: '01-t.md', create }]
        }),
      reason
    )
    assert.deepEqual(files(dir), before)
  })
}

test('Die Workflow-Datei behält ihre Zeilenenden', (t) => {
  const dir = project(t, '---\r\ntitle: A\r\n---\r\n', '{\r\n  "epics": []\r\n}\r\n')
  apply(dir, { newEpic: { id: 'farm', title: 'Farm', description: 'Hof' } })
  const workflow = readFileSync(join(dir, '.minimap/workflow.json'), 'utf8')
  assert.equal(JSON.parse(workflow).epics[0].id, 'farm')
  assert.doesNotMatch(workflow, /(?<!\r)\n/)
  assert.equal(spec(dir), '---\r\nepic: "farm"\r\ntitle: A\r\n---\r\n')
})

test('Gemischte Zeilenenden bleiben, wo sie sind', (t) => {
  const dir = project(t, '---\r\ntitle: A\neigen: 1\r\n---\n\r\n# A\n')
  apply(dir, { epic: 'farm' })
  assert.equal(spec(dir), '---\r\nepic: "farm"\r\ntitle: A\neigen: 1\r\n---\n\r\n# A\n')
})
