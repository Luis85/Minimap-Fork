import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, extname } from 'node:path'
import { catalog, kinds, umlExample } from '../../src/shared/diagrams/uml/catalog.ts'
import { readUml } from '../../src/shared/diagrams/uml/model.ts'
import { umlBoard } from '../../src/shared/diagrams/uml/board.ts'

const rules = [
  'Use unique ASCII ids starting with a letter. Keep labels short. List nodes in reading order. An edge goes from → to.',
  'Use details for one member per line. For composition and aggregation start at the whole. Point generalization and realization at the parent or contract.',
  'For ordinary diagrams use optional at: [column,row] with integers 0–99 to place nodes. Add note nodes for context. Use separate nodes for repeated occurrences.',
  'Sequence and communication messages require labels. List them chronologically. Timing uses one state per tick in each signal’s details.',
  'Up to 60 nodes and 120 edges. No self-links. Write a new .canvas file for each revision.'
]
export function umlDocs(subject) {
  if (!subject) return { exitCode: 0, result: { kinds, rules } }
  const kind = kinds.find((k) => k === subject)
  if (!kind) return { exitCode: 2, result: { error: 'unknown UML kind', kinds } }
  const { elements, links } = catalog[kind]
  return { exitCode: 0, result: { kind, elements, links, rules, example: umlExample(kind) } }
}

/** Ohne Ausgabeziel nur prüfen. Eine vorhandene Zeichnung gehört dem Nutzer. */
export async function whiteboard(file, out) {
  if (!file || (out !== undefined && extname(out) !== '.canvas'))
    return { exitCode: 2, result: { error: 'whiteboard <model.json> [--out <new.canvas>]' } }
  let input
  try {
    input = JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    return { exitCode: 1, result: { ok: false, error: String(error) } }
  }
  const read = readUml(input)
  if ('problem' in read) return { exitCode: 1, result: { ok: false, problem: read.problem } }
  const { model } = read
  const result = {
    ok: true,
    kind: model.kind,
    title: model.title,
    nodes: model.nodes.length,
    edges: model.edges.length
  }
  if (!out) return { exitCode: 0, result }
  return writeNew(out, umlBoard(model), result, '.canvas')
}
export async function writeNew(out, text, result, extension) {
  if (extname(out) !== extension) return { exitCode: 2, result: { error: 'Expected ' + extension } }
  try {
    await mkdir(dirname(out), { recursive: true })
    await writeFile(out, text, { flag: 'wx' })
    return { exitCode: 0, result: { ...result, out } }
  } catch (error) {
    return { exitCode: 2, result: { ok: false, error: String(error) } }
  }
}
