/**
 * Die Rückfrage zur Stufe im Terminal von `minimap serve` (agenten-zugriff/46, ADR 0059): zeigt die offenen Anfragen, die
 * der Kern nennt, eine nach der anderen, die älteste zuerst, und schickt ihm die Antwort. Entschieden wird im Kern
 * (`src/main/agent-api/access-requests.ts`): Seine Meldung sagt, ob die Antwort noch galt.
 *
 * - Nur eins der gezeigten Wörter erteilt oder lehnt ab. Alles andere, auch Enter allein, lässt die Anfrage offen.
 * - Was vor der Frage getippt war, zählt nicht, auch nicht der Rest einer angefangenen Zeile: Sonst erteilte eine Taste,
 *   die für etwas anderes gedacht war.
 * - Ließ sich nicht erteilen, sagt das Terminal den Grund und stellt dieselbe Frage neu: Die Anfrage ist noch offen.
 * - Endet die Eingabe (Strg+D, unter Windows Strg+Z und Enter), bleiben alle Anfragen offen, und es kommt keine Frage
 *   mehr. Strg+C gehört weiter dem Kern.
 * - Name und Ordner kommen von außen: Sie stehen je in einer eigenen Zeile hinter dem Wort von Minimap, gekürzt und ohne
 *   Steuerzeichen (`shown`).
 */
import type { AccessDuration } from '../../shared/agent-api/access'
import {
  accessAnswerLine,
  stillOpen,
  type AccessAnswer,
  type AccessOutcome,
  type AskedAccess,
  type CoreEvent
} from '../../shared/agent-api/core-events'
import type { Disposable } from '../ports/disposable'
import type { TerminalInput } from '../ports/terminal-input'
import { shown, type Words } from './own-command'

interface QuestionParts {
  input: TerminalInput
  /** Schreibt auf das Terminal. */
  say(text: string): void
  /** Schickt dem Kern eine Zeile. */
  send(line: string): void
  /** Strg+C, das nicht als Signal kam. */
  interrupt(): void
  words: Words
  /**
   * Liest, solange keine Frage steht, ab `rest`: getippte Befehle (remote-control/146) oder das Menü (482). `end` meldet das
   * Ende der Eingabe. Ohne ihn liest dann niemand.
   */
  idle?: ((end: () => void) => Disposable) | undefined
}

type AccessEvent = Extract<CoreEvent, { event: `access-${string}` }>

/** Die Frage auf dem Terminal. */
interface Shown {
  asked: AskedAccess
  /** Der Text steht da; vorher wird noch verworfen, was getippt ist. */
  visible: boolean
  reading?: Disposable
  /** Die Antwort ist unterwegs. */
  sent: boolean
  /** Nicht mehr offen, während die Frage noch gar nicht dastand. */
  closed: boolean
}

const NAME_MAX = 80
const FOLDER_MAX = 300

/** Kürzt in der Mitte: Anfang und Ende eines Pfads sagen am meisten. */
function shortened(text: string, max: number): string {
  const clean = shown(text).replaceAll(/\s+/gu, ' ')
  const half = Math.floor((max - 1) / 2)
  return clean.length > max ? `${clean.slice(0, half)}…${clean.slice(-half)}` : clean
}

/** Die Fristen zur Wahl; wie auf der Karte hat „Ansicht“ keine. */
const termsOf = ({ level }: AskedAccess): AccessDuration[] => (level === 'view' ? ['app'] : ['15m', '1h', 'app'])

function promptOf(asked: AskedAccess, { question }: Words['serve']): string {
  const terms = termsOf(asked).map((term) =>
    term === 'app' ? `${question.answers.app} (${question.untilEnd})` : question.answers[term]
  )
  return `${question.prompt(terms, question.answers.decline)}\n`
}

function questionOf(asked: AskedAccess, words: Words): string {
  const { question } = words.serve
  const { kind, id, name } = asked.holder
  const lines = [
    [question[kind], shortened(name, NAME_MAX)],
    ...(kind === 'client' ? [[question.id, shortened(id, NAME_MAX)]] : []),
    [question.folder, shortened(asked.folder, FOLDER_MAX)],
    [question.level, words.token.levels[asked.level]]
  ].map(([label, value]) => `  ${label}: ${value}\n`)
  return `\n${question.title}\n${lines.join('')}${promptOf(asked, words.serve)}`
}

/** Die Antwort zu einer Zeile, oder `undefined`, wenn sie keins der gezeigten Wörter ist. */
function answerOf(text: string, asked: AskedAccess, { question }: Words['serve']): AccessAnswer['answer'] | undefined {
  const typed = text.trim().toLowerCase()
  return [...termsOf(asked), 'decline' as const].find((answer) => question.answers[answer] === typed)
}

export function createServeQuestions({ input, say, send, interrupt, words, idle }: QuestionParts) {
  const { question } = words.serve
  let waiting: AskedAccess[] = []
  let current: Shown | undefined
  let over = false
  /** Liest zwischen den Fragen; `undefined`, solange eine steht. */
  let resting: Disposable | undefined
  let rests = false

  function rest(): void {
    if (rests && idle && !resting && !over && !current) resting = idle(ended)
  }

  function next(): void {
    const asked = over || current ? undefined : waiting.shift()
    if (!asked) return rest()
    // Erst dann fragen: Zwei Leser nähmen einander die Zeilen weg.
    resting?.dispose()
    resting = undefined
    current = { asked, visible: false, sent: false, closed: false }
    void show(current)
  }

  /** Fertig mit dieser Frage: Niemand liest mehr, und die nächste kommt. */
  function done(one: Shown): void {
    one.reading?.dispose()
    current = undefined
    next()
  }

  function ended(): void {
    if (over) return
    over = true
    say(`${question.ended}\n`)
  }

  async function show(one: Shown): Promise<void> {
    const typed = await input.discard(interrupt)
    if (over) return
    if (one.closed) return done(one)
    if (typed === 'ended') return ended()
    say(questionOf(one.asked, words))
    one.visible = true
    let early = typed === 'half-line'
    one.reading = input.lines({
      line(text) {
        if (early) {
          early = false
          return say(`${question.early}\n`)
        }
        const answer = answerOf(text, one.asked, words.serve)
        if (!answer) return say(`${question.unclear}. ${promptOf(one.asked, words.serve)}`)
        one.reading?.dispose()
        one.sent = true
        send(accessAnswerLine({ request: one.asked.request, answer }))
      },
      end: ended
    })
  }

  function closed(request: number): void {
    waiting = waiting.filter((asked) => asked.request !== request)
    // Ist die Antwort schon unterwegs, sagt der Kern gleich selbst, dass sie zu spät kam.
    if (current?.asked.request !== request || current.sent) return
    if (!current.visible) return void (current.closed = true)
    say(`${question.closed}\n`)
    done(current)
  }

  /** Was der Kern zur Antwort sagt. */
  function answered(one: Shown, outcome: AccessOutcome): void {
    say(`${question[outcome]}\n`)
    if (!stillOpen(outcome)) return done(one)
    Object.assign(one, { visible: false, sent: false })
    void show(one)
  }

  return {
    heard(event: AccessEvent): void {
      if (over) return
      if (event.event === 'access-asked') {
        const { event: _event, ...asked } = event
        waiting.push(asked)
        next()
      } else if (event.event === 'access-closed') closed(event.request)
      else if (current?.sent && current.asked.request === event.request) answered(current, event.outcome)
    },
    /** Ab jetzt nimmt `idle` Zeilen, wann immer keine Frage steht. */
    rest(): void {
      rests = true
      rest()
    },
    /** Der Kern ist zu Ende: Niemand liest mehr, sonst endete die CLI nicht. */
    dispose(): void {
      over = true
      resting?.dispose()
      current?.reading?.dispose()
    }
  }
}
