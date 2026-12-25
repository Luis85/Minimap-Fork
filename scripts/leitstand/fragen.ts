/**
 * Die Fragen an den Nutzer aus allen Laufdateien und ihre Kennungen. Unter der Kennung liegt die Antwort in der Datenbank
 * der Seite: Sie hängt darum nur an Kennung und Wortlaut der Frage, nie an ihrem Platz, und keine Frage bekommt die einer
 * anderen. Ohne Node.
 */
import { maskText } from '../../src/shared/util/mask-secrets.ts'
import { textDigest } from '../../src/shared/util/text-digest.ts'
import { TEXT } from './beschriftung.ts'
import type { Question, Run } from './schema.ts'

const SPELLED: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' }
const LONGEST = 60
const HASH = 8

/** `base`, gekürzt, mit einem kurzen Hash von `of`: zusammen nie länger, als eine Kennung sein darf. */
const hashed = (base: string, of: string): string =>
  `${base.slice(0, LONGEST - HASH - 1).replace(/-+$/u, '') || 'frage'}-${textDigest(of).slice(0, HASH)}`

/**
 * Die Kennung einer Frage aus ihrer eigenen oder ihrem Text. Ginge dabei mehr verloren als Leerraum und das Fragezeichen am
 * Ende, hängt ein Hash daran, damit zwei Fragen nie dieselbe bekommen („C++“ und „C#“).
 */
export function questionId({ id, text }: { id?: string | null | undefined; text?: string }): string {
  const given = (id ?? text ?? '').toLowerCase().normalize('NFC')
  if (!given) return 'frage'
  const spelled = given
    .replace(/[äöüß]/gu, (char) => SPELLED[char] ?? char)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
  const plain = spelled.replace(/[^a-z0-9]+/gu, '-')
  const complete = /[a-z0-9]/u.test(plain) && !/[^a-z0-9\s-]/u.test(spelled.replace(/\?$/u, ''))
  return complete && plain.length <= LONGEST ? plain : hashed(plain, given)
}

/** Gleich ist eine Frage auch dann, wenn einer von beiden Zugangsdaten darin ausgeblendet hat. */
export const sameText = (a: string | null | undefined, b: string): boolean =>
  a === b || (!!a && maskText(a) === maskText(b))

export interface QuestionView extends Question {
  id: string
  /** Wer fragt. */
  from: string
  /** Fachbereiche, in deren Datei die Frage noch ohne Antwort steht. */
  askedBy: string[]
}
type Questions = Map<string, QuestionView>

const sameQuestion = (held: Question, { text }: Question): boolean =>
  sameText(held.text, text) || sameText(held.asks, text)

/** Unter dieser Kennung steht `question` schon, oder sie ist für sie frei; belegte überspringt die Suche. */
function placeOf(question: Question, questions: Questions, first: string): string {
  for (let id = first, round = 0; ; id = hashed(first, `${++round} ${question.text}`)) {
    const held = questions.get(id)
    if (!held || sameQuestion(held, question)) return id
  }
}

interface Asked {
  question: Question
  /** Der Fachbereich, der fragt; ohne ihn steht die Frage in `lauf.json`. */
  by?: string
}

const FILLED = ['short', 'recommendation', 'why', 'blocks', 'answer'] as const
/** Nimmt die Frage auf. Steht sie schon da, gilt die erste Fassung; was nur die zweite weiß, kommt dazu. */
function add(questions: Questions, id: string, { question, by }: Asked): void {
  const askedBy = by && !question.answer ? [by] : []
  const held = questions.get(id)
  if (!held) questions.set(id, { ...question, id, from: by ?? TEXT.lead, askedBy })
  else {
    for (const key of FILLED) held[key] ||= question[key]
    held.askedBy.push(...askedBy)
  }
}

/**
 * Die Fragen der Fachbereiche nach Kennung. Eine Frage, die der Art-Director führt, gilt in seiner Fassung und behält seine
 * Kennung; formuliert er um, steht der Wortlaut des Fachbereichs in `asks`. Die Antwort nennt, was doppelt vergeben ist.
 */
function addDepartments(questions: Questions, asked: readonly Asked[]): string[] {
  const own = new Map<string, Asked[]>()
  for (const one of asked) {
    const id = questionId(one.question)
    const known = [id, placeOf(one.question, questions, hashed(id, one.question.text))].find((at) => {
      const held = questions.get(at)
      return held && sameQuestion(held, one.question)
    })
    if (known) add(questions, known, one)
    else own.set(id, [...(own.get(id) ?? []), one])
  }
  return [...own].flatMap(([id, group]) => {
    const clash = questions.has(id) || group.some(({ question }) => !sameText(group[0]?.question.text, question.text))
    // Bei einem Streit trägt jede Fassung ihren Hash, sonst hinge die Kennung daran, wer zuerst gelesen wird.
    for (const one of group) {
      const place = clash ? placeOf(one.question, questions, hashed(id, one.question.text)) : id
      add(questions, place, one)
    }
    return clash && group.some(({ question }) => !question.answer) ? [id] : []
  })
}

/** Die Fragen aller Dateien, jede einmal; eine andere Frage unter derselben Kennung verschwindet nie. */
export function questionsOf(run: Run, files: readonly { title: string; questions: readonly Question[] }[]) {
  const questions: Questions = new Map()
  const twice = run.questions.flatMap((question) => {
    const id = questionId(question)
    const place = placeOf(question, questions, id)
    add(questions, place, { question })
    return place === id || question.answer ? [] : [id]
  })
  const asked = files.flatMap(({ title, questions: own }) => own.map((question) => ({ question, by: title })))
  const clashes = [...twice, ...addDepartments(questions, asked)]
  const all = [...questions.values()]
  return {
    open: all.filter(({ answer }) => !answer),
    /** Kennungen, unter denen verschiedene Fragen stehen. */
    clashes: [...new Set(clashes)],
    /** Beantwortet, aber der Fachbereich weiß es noch nicht. */
    relay: all.filter(({ answer, askedBy }) => answer && askedBy.length).map(({ id, askedBy }) => ({ id, to: askedBy }))
  }
}
