/**
 * Was der Nutzer im Leitstand geklickt hat, aus dem Export der Datenbank des Artefakts: `db_list` mit `as_file` schreibt je
 * Sammlung eine Datei mit einem Dokument je Zeile. Zu welcher Sammlung ein Dokument gehört, zeigen seine Felder.
 */
import * as v from 'valibot'
import { isRecord } from '../../src/shared/util/as-object.ts'
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { TEXT } from './beschriftung.ts'
import { type QuestionView, questionId } from './rechnen.ts'
import type { Run } from './schema.ts'

const base = { at: v.optional(v.string()), gelesen: v.optional(v.unknown()) }
const document = v.object({
  id: v.pipe(v.string(), v.regex(/^[\w-]{1,200}$/)),
  version: v.optional(v.number()),
  data: v.union([
    v.object({
      question: v.string(),
      text: v.string(),
      choice: v.optional(v.string()),
      recommendation: v.optional(v.string()),
      ...base
    }),
    v.object({ value: v.picklist(['weiter', 'abschliessen', 'anhalten']), ...base }),
    v.object({ text: v.string(), ...base })
  ])
})
type Document = v.InferOutput<typeof document>
type Answer = Extract<Document['data'], { question: string }>

/** Alle Dokumente der Datei. Zeilen, die keines sind (eine Zusammenfassung, eine Hülle), fallen heraus. */
export function readExport(text: string): Document[] {
  const parse = (part: string): unknown => {
    try {
      return JSON.parse(part)
    } catch {
      return undefined
    }
  }
  const whole = parse(text)
  const found =
    whole === undefined ? text.split('\n').map(parse) : isRecord(whole) && 'docs' in whole ? whole['docs'] : whole
  return (Array.isArray(found) ? found : [found]).flatMap((one) => {
    const read = v.safeParse(document, one)
    return read.success ? [read.output] : []
  })
}

interface Receipt {
  op: 'merge'
  path: string
  ifVersion?: number
  data: { gelesen: string; ergebnis: string }
}

interface Inbox {
  /** Was in `lauf.json` einzutragen ist; die Frage eines Fachbereichs kommt mit ihrem Text dazu. */
  answers: { id: string; text?: string; answer: string }[]
  lines: string[]
  receipts: Receipt[]
}

const answerText = ({ choice, recommendation, text }: Answer): string =>
  choice === 'empfehlung' && recommendation ? TEXT.answers.accepted(recommendation) : text

/** Gleich ist eine Frage auch dann, wenn die Seite Zugangsdaten darin ausgeblendet hat. */
const sameText = (shown: string, text: string): boolean => shown === text || shown === maskText(text)

/** Ordnet neue Dokumente den offenen Fragen zu. Was schon quittiert ist, kommt nicht noch einmal. */
export function sortInbox(documents: readonly Document[], run: Run, open: readonly QuestionView[], at: string): Inbox {
  const inbox: Inbox = { answers: [], lines: [], receipts: [] }
  const receipt = ({ version }: Document, path: string, ergebnis: string): void => {
    inbox.receipts.push({
      op: 'merge',
      path,
      ...(version ? { ifVersion: version } : {}),
      data: { gelesen: at, ergebnis }
    })
  }
  const answered = (doc: Document, data: Answer): void => {
    const { id } = doc
    const answer = answerText(data)
    const own = run.questions.find((one) => questionId(one) === id)
    const asked = open.find((one) => one.id === id) ?? own
    const matches = !!asked && sameText(data.question, asked.text)
    const known = matches && own?.answer === answer
    const { entered, known: already, outdated, gone } = TEXT.answers
    const result = known ? already : matches ? entered : asked ? outdated : gone
    if (matches && !known) inbox.answers.push({ id, ...(own ? {} : { text: asked.text }), answer })
    inbox.lines.push(`Antwort „${id}“: ${maskText(answer)} (${result})`)
    receipt(doc, `answers/${id}`, result)
  }
  for (const doc of documents.filter(({ data }) => !data.gelesen)) {
    const { data, id } = doc
    if ('question' in data) answered(doc, data)
    else if ('value' in data) {
      inbox.lines.push(`Tempo: ${TEXT.page.pace[data.value]} (${data.value})`)
      receipt(doc, `steuerung/${id}`, TEXT.answers.read)
    } else {
      inbox.lines.push(`Nachricht: ${maskText(data.text)}`)
      receipt(doc, `nachrichten/${id}`, TEXT.answers.read)
    }
  }
  return inbox
}
