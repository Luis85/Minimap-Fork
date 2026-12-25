/**
 * Die Fragen an den Nutzer aus allen Laufdateien und ihre Kennungen. Unter der Kennung liegt die Antwort in der Datenbank
 * der Seite: Sie hängt darum nur an Kennung und Wortlaut der Frage, nie an ihrem Platz, und keine Frage bekommt die einer
 * anderen. Ohne Node.
 */
import { textDigest } from '../../src/shared/util/text-digest.ts'
import { TEXT } from './beschriftung.ts'
import type { Question, Run } from './schema.ts'

const LONGEST = 60
const HASH = 8

/** `base`, gekürzt, mit einem kurzen Hash von `of`: zusammen nie länger als eine Kennung sein darf. */
const hashed = (base: string, of: string): string =>
  `${base.slice(0, LONGEST - HASH - 1).replace(/-+$/u, '')}-${textDigest(of).slice(0, HASH)}`

/** Die Kennung einer Frage aus ihrer eigenen oder ihrem Text. Was dafür zu lang ist, bleibt durch einen Hash eindeutig. */
export function questionId({ id, text }: { id?: string | null | undefined; text?: string }): string {
  const own = id ?? text ?? ''
  const slug = own.toLowerCase().replace(/[^a-z0-9]+/gu, '-')
  return slug.length > LONGEST ? hashed(slug, own) : slug || 'frage'
}

export interface QuestionView extends Question {
  id: string
  /** Wer fragt. */
  from: string
}

const sameQuestion = (held: Question, { text }: Question): boolean => held.text === text || held.asks === text

/** Unter dieser Kennung steht `question` schon, oder sie ist für sie frei; belegte überspringt die Suche. */
function placeOf(question: Question, questions: ReadonlyMap<string, QuestionView>, first: string): string {
  for (let id = first, round = 0; ; id = hashed(first, `${++round} ${question.text}`)) {
    const held = questions.get(id)
    if (!held || sameQuestion(held, question)) return id
  }
}

/** Nimmt die Frage auf. Steht sie schon da, gilt die erste Fassung; was nur die zweite weiß, kommt dazu. */
function add(questions: Map<string, QuestionView>, id: string, question: Question, from: string): void {
  const held = questions.get(id)
  if (!held) questions.set(id, { ...question, id, from })
  else {
    held.blocks ||= question.blocks
    held.answer ||= question.answer
  }
}

interface Asked {
  question: Question
  from: string
}

/**
 * Die Fragen der Fachbereiche nach Kennung. Eine Frage, die der Art-Director führt, gilt in seiner Fassung und behält seine
 * Kennung; formuliert er um, steht der Wortlaut des Fachbereichs in `asks`.
 */
function addDepartments(questions: Map<string, QuestionView>, asked: readonly Asked[]): string[] {
  const own = new Map<string, Asked[]>()
  for (const one of asked) {
    const id = questionId(one.question)
    const known = [id, placeOf(one.question, questions, hashed(id, one.question.text))].find((at) => {
      const held = questions.get(at)
      return held && sameQuestion(held, one.question)
    })
    if (known) add(questions, known, one.question, one.from)
    else own.set(id, [...(own.get(id) ?? []), one])
  }
  return [...own].flatMap(([id, group]) => {
    const clash = questions.has(id) || group.some(({ question }) => question.text !== group[0]?.question.text)
    // Bei einem Streit trägt jede Fassung ihren Hash, sonst hinge die Kennung daran, wer zuerst gelesen wird.
    for (const { question, from } of group) {
      const place = clash ? placeOf(question, questions, hashed(id, question.text)) : id
      add(questions, place, question, from)
    }
    return clash && group.some(({ question }) => !question.answer) ? [id] : []
  })
}

/** Offene Fragen, jede einmal, und die Kennungen, unter denen verschiedene Fragen stehen. */
export function questionsOf(
  run: Run,
  files: readonly { title: string; questions: readonly Question[] }[]
): { questions: QuestionView[]; clashes: string[] } {
  const questions = new Map<string, QuestionView>()
  const twice = run.questions.flatMap((question) => {
    const id = questionId(question)
    const place = placeOf(question, questions, id)
    add(questions, place, question, TEXT.lead)
    return place === id || question.answer ? [] : [id]
  })
  const asked = files.flatMap(({ title, questions: own }) => own.map((question) => ({ question, from: title })))
  const clashes = [...twice, ...addDepartments(questions, asked)]
  return { questions: [...questions.values()].filter(({ answer }) => !answer), clashes: [...new Set(clashes)] }
}
