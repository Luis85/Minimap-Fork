// Der Befehl `npm run workflows` (workflows/79) ohne Prozess und Ausgabe. Jede Regel kommt aus der App: Bibliothek,
// Modellprüfung, Startplan und die Texte der Oberfläche.
import * as v from 'valibot'
import { environmentFiles } from '../../src/main/adapters/node-files/text-files.ts'
import { createWorkflowLibrary } from '../../src/main/workflows/library.ts'
import { buildPlan } from '../../src/main/workflows/policy/plan.ts'
import { archived, boundDefinition } from '../../src/main/workflows/publications.ts'
import { absolutePath } from '../../src/shared/brands.ts'
import { workflows as contract } from '../../src/shared/contract/workflows.ts'
import { FILE_REASONS, fileProblemText } from '../../src/shared/file-problem.ts'
import { messagesFor } from '../../src/shared/i18n/index.ts'
import { promptLevel } from '../../src/shared/workflows/effects.ts'
import { validateWorkflow } from '../../src/shared/workflows/validation.ts'

const usage = `Aufruf:
  npm run workflows -- pruefen [name…]
  npm run workflows -- veroeffentlichen <name…> --fassung <fassung>
Ohne Namen prüft „pruefen“ alle Entwürfe unter .minimap/workflows/, die nicht archiviert sind.`

const texts = messagesFor('de')
const { canvas, library: words, monitor } = texts.workflows

/** Der Text zu einem Grund der Bibliothek; Gründe ohne eigenen Text heißen wie in der Oberfläche „ungültig“. */
function problemText({ reason, entry }) {
  const own = words[reason]
  if (typeof own === 'string') return own
  if (FILE_REASONS.includes(reason)) return fileProblemText({ reason, entry }, texts.failures.file)
  return words.invalid
}

const problemFinding = (problem) => ({
  file: problem.entry,
  error: true,
  rule: problem.reason,
  text: problemText(problem)
})

/** Name und Kennung eines Schritts, Flusses oder des Workflows selbst. */
function stepLabel(definition, id) {
  const node = definition.nodes.find((n) => n.id === id)
  if (node) return `${node.name || canvas.kinds[node.kind]} (${id})`
  const flow = definition.flows.find((f) => f.id === id)
  if (flow) return `${flow.name || canvas.sequence} (${id}, ${flow.sourceId} → ${flow.targetId})`
  return id === definition.id ? `${definition.name} (${id})` : id
}

function modelFindings({ file, definition }) {
  return validateWorkflow(definition).findings.map(({ elementId, code, severity }) => ({
    file,
    id: elementId,
    step: stepLabel(definition, elementId),
    error: severity === 'error',
    rule: code,
    text: canvas.findings[code]
  }))
}

/** Aufrufe, deren Fassung das Veröffentlichen nicht binden könnte. */
function bindingFindings({ file, definition }, published) {
  return definition.nodes
    .filter((node) => !boundDefinition({ ...definition, nodes: [node] }, published, true))
    .map(({ id }) => ({ file, id, step: stepLabel(definition, id), error: true, rule: 'binding', text: words.binding }))
}

/**
 * Der Startplan je Schritt, als wäre der Entwurf veröffentlicht. Welche Session ein Auftrag fortführen darf, prüft
 * schon `validateWorkflow`; ob ein Anbieter bereit ist, weiß nur die laufende App.
 */
function planFindings({ file, definition }, folder) {
  const draft = { ...definition, version: 'entwurf', settings: { ...definition.settings, archived: false } }
  const authority = ({ node, effect }) => ({
    allowed: true,
    connected: true,
    level: effect.right === 'prompt' ? promptLevel(node, effect) : 'full'
  })
  const findings = []
  for (const { id } of definition.nodes) {
    const plan = buildPlan(folder, draft, file, authority, id)
    if (!('reason' in plan)) continue
    const { reason } = plan
    // Vertrauliche Angaben sucht der Startplan im ganzen Workflow: ein Befund, nicht einer je Schritt.
    const at = reason === 'sensitive' ? definition.id : id
    findings.push({
      file,
      id: at,
      step: stepLabel(definition, at),
      error: true,
      rule: reason,
      text: monitor.errors[reason]
    })
    if (reason === 'sensitive') break
  }
  return findings
}

/** Startplan und Bindung nennen nur Schritte, an denen die Modellprüfung keinen Fehler fand. */
function check(doc, published, folder) {
  const model = modelFindings(doc)
  const known = new Set(model.filter((f) => f.error).map((f) => f.id))
  const more = [...bindingFindings(doc, published), ...planFindings(doc, folder)]
  return [...model, ...more.filter((f) => !known.has(f.id))]
}

/** @param {{ file: string, step?: string, error: boolean, rule: string, text: string }} finding */
const lineOf = ({ file, step, error, rule, text }) =>
  [file, step, `${error ? 'Fehler' : 'Hinweis'} ${rule}`, text].filter(Boolean).join(' · ')

async function openAll(library, files) {
  const documents = []
  const problems = []
  for (const file of files) {
    const doc = await library.open({ file })
    if ('reason' in doc) problems.push(doc)
    else documents.push(doc)
  }
  return { documents, problems }
}

function readArguments([command, ...rest]) {
  const at = rest.indexOf('--fassung')
  const version = at < 0 ? undefined : rest[at + 1]
  const names = at < 0 ? rest : rest.toSpliced(at, 2)
  if (names.some((name) => name.startsWith('-'))) return { reason: 'usage' }
  if (command === 'pruefen' && at < 0) return { names }
  const input = { file: 'x', revision: 'x', version }
  if (command === 'veroeffentlichen' && names.length && v.is(contract.publish.input, input)) return { names, version }
  return { reason: 'usage' }
}

/** Die gewählten Entwürfe; ein Name geht mit und ohne `.bpmn`. */
function choose(listing, names) {
  const drafts = listing.items.filter((item) => item.version === undefined)
  if (!names.length) return { files: drafts.filter((item) => !item.archived).map((item) => item.file) }
  const known = new Set([...drafts.map((item) => item.file), ...listing.problems.map((p) => p.entry)])
  const files = [...new Set(names.map((name) => (name.endsWith('.bpmn') ? name : name + '.bpmn')))]
  const unknown = files.filter((file) => !known.has(file))
  return unknown.length ? { reason: 'unknown', unknown } : { files }
}

/** Erst alles prüfen, dann schreiben: Ein Fehler in einem Entwurf hält auch die anderen an. */
function refusals(documents, listing, version) {
  return documents.flatMap(({ file, definition }) => {
    if (archived(definition)) return [problemFinding({ entry: file, reason: 'archived' })]
    const taken = listing.items.some((item) => item.id === definition.id && item.version === version)
    return taken ? [problemFinding({ entry: file, reason: 'exists' })] : []
  })
}

async function publishAll(library, documents, version) {
  const lines = []
  for (const { file, revision } of documents) {
    const made = await library.publish({ file, revision, version })
    if ('reason' in made) return { lines, failed: lineOf({ ...problemFinding(made), file }) }
    lines.push(`${file} · veröffentlicht als Fassung ${version}: ${made.file}`)
  }
  return { lines }
}

const failure = (err, exitCode, out = '') => ({ out, err, exitCode })

export async function runWorkflows(args, folder) {
  const call = readArguments(args)
  if ('reason' in call) return failure(usage, 2)
  const environment = absolutePath(folder)
  const library = createWorkflowLibrary(environmentFiles, environment)
  const listing = await library.list()
  if ('reason' in listing) return failure(lineOf(problemFinding(listing)), 1)
  const chosen = choose(listing, call.names)
  if (chosen.unknown) return failure(`Kein Entwurf: ${chosen.unknown.join(', ')}\n${usage}`, 2)

  const published = await openAll(
    library,
    listing.items.filter((item) => item.version).map((item) => item.file)
  )
  const drafts = await openAll(library, chosen.files)
  // Ohne Namen zählt auch, was sich nicht lesen lässt, samt veröffentlichter Fassungen.
  const unread = call.names.length ? drafts.problems : [...listing.problems, ...published.problems, ...drafts.problems]
  const findings = [
    ...unread.map(problemFinding),
    ...drafts.documents.flatMap((doc) => check(doc, published.documents, environment)),
    ...(call.version ? refusals(drafts.documents, listing, call.version) : [])
  ]
  const lines = findings.map(lineOf)
  const errors = findings.filter((f) => f.error).length
  lines.push(`${chosen.files.length} geprüft, ${errors} Fehler, ${findings.length - errors} Hinweise`)
  if (errors) return failure(call.version ? 'Nichts veröffentlicht.' : '', 1, lines.join('\n'))
  if (!call.version) return { out: lines.join('\n'), err: '', exitCode: 0 }
  const result = await publishAll(library, drafts.documents, call.version)
  return failure(result.failed ?? '', result.failed ? 1 : 0, [...lines, ...result.lines].join('\n'))
}
