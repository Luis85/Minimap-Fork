/**
 * Was der Nutzer im Leitstand geklickt hat, aus dem Export der Datenbank des Artefakts: `db_list` mit `as_file` schreibt je
 * Sammlung eine Datei mit einem Dokument je Zeile. Zu welcher Sammlung ein Dokument gehört, zeigen seine Felder.
 */
import * as v from 'valibot'
import { isRecord } from '../../src/shared/util/as-object.ts'
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { TEXT } from './beschriftung.ts'
import { parseJson } from './json.ts'
import { questionId, sameText } from './fragen.ts'
import type { Overview } from './rechnen.ts'
import { type Pace, PACES, type Question, type Run } from './schema.ts'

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
    v.object({ value: v.picklist(PACES), ...base }),
    v.object({ text: v.string(), ...base })
  ])
})
type Document = v.InferOutput<typeof document>
type Answer = Extract<Document['data'], { question: string }>

const parsed = (part: string): unknown => {
  const read = parseJson(part)
  return read.problem === undefined ? read.value : undefined
}

function linesOf(text: string): unknown[] {
  const whole = parsed(text)
  const found =
    whole === undefined ? text.split('\n').map(parsed) : isRecord(whole) && 'docs' in whole ? whole['docs'] : whole
  return Array.isArray(found) ? found : [found]
}

/** Alle Dokumente der Datei. Zeilen, die keines sind (eine Zusammenfassung, eine Hülle), fallen heraus. */
export const readExport = (text: string): Document[] =>
  linesOf(text).flatMap((one) => {
    const read = v.safeParse(document, one)
    return read.success ? [read.output] : []
  })

/** Die Kennungen der Dokumente, die nicht passen: Sie sehen sonst aus, als hätte der Nutzer nichts geklickt. */
export const strangeIn = (text: string): string[] =>
  linesOf(text).flatMap((one) =>
    isRecord(one) && 'id' in one && 'data' in one && !v.is(document, one)
      ? [maskText(String(one['id']).slice(0, 80))]
      : []
  )

/** Ob die Datei aus der Datenbank stammt: Dokumente, eine leere Sammlung oder gar nichts. */
export const isExport = (text: string): boolean =>
  !text.trim() ||
  readExport(text).length + strangeIn(text).length > 0 ||
  linesOf(text).every((one) => isRecord(one) && one['count'] === 0)

const collectionOf = ({ data }: Document): string =>
  'question' in data ? 'answers' : 'value' in data ? 'steuerung' : 'nachrichten'

/** Je Dokument die neueste Fassung, auch wenn es in mehreren Exporten steht; eine alte Antwort gewinnt nie. */
function newest(documents: readonly Document[]): Document[] {
  const byPath = new Map<string, Document>()
  // Erst die Fassung, dann die Quittung, dann die Zeit; gleich breit geschrieben, damit der Vergleich als Text stimmt.
  const age = ({ version = 0, data }: Document): string =>
    `${String(version).padStart(16, '0')} ${data.gelesen ? 1 : 0} ${data.at ?? ''}`
  for (const one of documents) {
    const path = `${collectionOf(one)}/${one.id}`
    const held = byPath.get(path)
    if (!held || age(one) > age(held)) byPath.set(path, one)
  }
  return [...byPath.values()]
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
  /** Das neue Tempo, wenn der Nutzer eines gewählt hat. */
  pace?: Pace
  lines: string[]
  receipts: Receipt[]
}

const answerText = ({ choice, recommendation, text }: Answer): string =>
  choice === 'empfehlung' && recommendation ? TEXT.answers.accepted(recommendation) : text

/** Die Frage zur Antwort: unter ihrer Kennung oder, wenn sie seit dem Klick eine andere bekam, die eine mit demselben Text. */
function askedOf(id: string, text: string, all: readonly Question[]): Question | undefined {
  const here = all.find((one) => questionId(one) === id)
  if (here && sameText(text, here.text)) return here
  const same = all.filter((one) => sameText(text, one.text))
  return new Set(same.map(questionId)).size === 1 ? same[0] : here
}

/** Ordnet neue Dokumente den offenen Fragen zu. Was schon quittiert ist, kommt nicht noch einmal. */
export function sortInbox(
  documents: readonly Document[],
  run: Run,
  { questions: open, relay }: Pick<Overview, 'questions' | 'relay'>,
  at: string
): Inbox {
  const inbox: Inbox = { answers: [], lines: [], receipts: [] }
  const relays: string[] = []
  const receipt = (doc: Document, ergebnis: string): void => {
    inbox.receipts.push({
      op: 'merge',
      path: `${collectionOf(doc)}/${doc.id}`,
      ...(doc.version ? { ifVersion: doc.version } : {}),
      data: { gelesen: at, ergebnis }
    })
  }
  const { entered, known, outdated, gone, kept, conflict } = TEXT.answers
  const answered = (doc: Document, data: Answer): void => {
    const answer = answerText(data)
    const asked = askedOf(doc.id, data.question, [...open, ...run.questions])
    const id = asked ? questionId(asked) : doc.id
    const own = run.questions.find((one) => questionId(one) === id)
    const matches = !!asked && sameText(data.question, asked.text)
    const said = (result: string): void => {
      inbox.lines.push(`Antwort „${id}“: ${maskText(answer)} (${result})`)
      receipt(doc, result)
    }
    if (!matches) return said(asked ? outdated : gone)
    const to = [
      ...(open.find((one) => one.id === id)?.askedBy ?? []),
      ...relay.flatMap((one) => (one.id === id ? one.to : []))
    ]
    if (to.length) relays.push(TEXT.answers.relay(id, to.join(', ')))
    if (own?.answer === answer) return said(known)
    if (own?.answer) {
      said(kept(maskText(own.answer)))
      inbox.lines.push(`  ${conflict(id, maskText(own.answer))}`)
      return
    }
    inbox.answers.push({ id, ...(own ? {} : { text: asked.text }), answer })
    said(entered)
  }
  for (const doc of newest(documents).filter(({ data }) => !data.gelesen)) {
    const { data } = doc
    if ('question' in data) answered(doc, data)
    else {
      if ('value' in data) inbox.pace = data.value
      inbox.lines.push(
        'value' in data ? `Tempo: ${TEXT.page.pace[data.value]} (${data.value})` : `Nachricht: ${maskText(data.text)}`
      )
      receipt(doc, TEXT.answers.read)
    }
  }
  inbox.lines.push(...relays)
  return inbox
}
