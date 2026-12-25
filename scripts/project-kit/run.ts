/** Ein Aufruf des Projekt-Kits ohne Prozess: Angaben hinein, Ausgabe und Exit-Code heraus. Schreibt nichts. */
import { parseArgs } from 'node:util'
import { KIT_FILE, KIT_VERSION } from '../../src/shared/project-kit/head'
import { callOf, type Answer, type Call, type Command, type Misuse, type Need } from './command'
import { commands } from './commands/index'
import { problemWords, type ProjectFiles } from './files'
import { listLine } from './text'

/** Was Zustand außerhalb des Projektordners hat; das fehlt jeder Antwort. */
const ALWAYS_NEEDS: readonly Need[] = [
  { what: 'sessions', name: 'Sessions', why: 'ihr Zustand liegt nicht im Projektordner' },
  { what: 'terminals', name: 'Terminals', why: 'ihr Zustand liegt nicht im Projektordner' },
  { what: 'autopilot', name: 'Autopilot', why: 'sein Zustand liegt nicht im Projektordner' },
  { what: 'harness', name: 'Harness', why: 'sein Zustand liegt nicht im Projektordner' }
]

interface Output {
  out: string
  err: string
  exitCode: 0 | 1 | 2
}

/**
 * Liest die Angaben hinter dem Befehl nach dessen Optionen. `strict` ist aus: Die Sätze von Node sind englisch, darum prüft
 * die Schleife dasselbe an den Teilen und sagt es auf Deutsch.
 */
function readCall(command: Command, args: string[]): Call | Misuse {
  const options: Command['options'] = { ...command.options, json: { type: 'boolean' } }
  const { values, positionals, tokens } = parseArgs({
    args,
    options,
    allowPositionals: true,
    strict: false,
    tokens: true
  })
  for (const token of tokens) {
    if (token.kind !== 'option') continue
    const { name, rawName, value, inlineValue } = token
    if (!Object.hasOwn(options, name)) return { misuse: `Die Option ${rawName} gibt es bei ${command.name} nicht.` }
    const takesText = options[name]?.type === 'string'
    if (!takesText && value !== undefined) return { misuse: `Die Option ${rawName} nimmt keinen Wert.` }
    // Hinter `--status --blockiert` fehlt der Wert; mit `--status=-x` ist er gemeint.
    if (takesText && (value === undefined || (!inlineValue && /^-./.test(value))))
      return { misuse: `Die Option ${rawName} braucht einen Wert.` }
  }
  const [min, max] = command.arguments
  if (positionals.length < min || positionals.length > max) return { misuse: `Aufruf: ${callOf(command)}` }
  const given = new Map(Object.entries(values))
  return {
    args: positionals,
    text: (option) => {
      const value = given.get(option)
      return typeof value === 'string' ? value : undefined
    },
    has: (option) => given.get(option) === true
  }
}

function answerOf(argv: readonly string[], files: ProjectFiles, kit: string): Answer | Misuse {
  // `--help` gilt an jeder Stelle, auch hinter einem Befehl und seinen Angaben.
  if (argv.some((part) => part === '--help' || part === '-h')) return answerOf(['hilfe'], files, kit)
  const at = argv.findIndex((part) => !part.startsWith('-'))
  const name = argv[at] === 'help' ? 'hilfe' : argv[at]
  if (name === undefined) return { misuse: 'Der Befehl fehlt.' }
  const command = commands.find((one) => one.name === name)
  if (!command) {
    const need = ALWAYS_NEEDS.find(({ what }) => what === name)
    return { misuse: need ? `${need.name}: Minimap nötig, ${need.why}.` : `Den Befehl „${name}“ gibt es nicht.` }
  }
  const call = readCall(command, argv.toSpliced(at, 1))
  const answer = 'misuse' in call ? call : command.run(call, { files, kit, commands })
  return 'misuse' in answer ? { ...answer, call: callOf(command) } : answer
}

/** Steuerzeichen und Zeichen für die Schreibrichtung: Text aus einem fremden Projekt darf das Terminal nicht steuern und keinen anderen vortäuschen. */
const UNSAFE = /[\p{Cc}\p{Bidi_Control}]/gu

/** Der Text ohne diese Zeichen, außer Zeilenende und Tabulator. */
const printable = (text: string): string => text.replace(UNSAFE, (char) => (char === '\n' || char === '\t' ? char : ''))

/** JSON, in dem diese Zeichen als `\uXXXX` stehen: Die Daten bleiben gleich. `JSON.stringify` lässt DEL, C1 und Bidi roh. */
const printableJson = (data: Record<string, unknown>): string =>
  JSON.stringify(data, null, 2).replace(UNSAFE, (char) =>
    char === '\n' ? char : `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`
  )

/** Führt einen Aufruf aus; `kit` ist der Text der laufenden Datei. */
export function runKit(argv: readonly string[], files: ProjectFiles, kit: string): Output {
  const json = argv.includes('--json')
  const print = (data: Record<string, unknown>): string => printableJson({ kit: KIT_VERSION, ...data })
  const answer = answerOf(argv, files, kit)
  if ('misuse' in answer) {
    const usage = answer.call === undefined ? [] : [`Aufruf: ${answer.call}`]
    // Bei falscher Zahl der Angaben ist der Aufruf schon der ganze Satz.
    const said = usage.includes(answer.misuse) ? [] : [answer.misuse, '']
    const err = printable([...said, ...usage, `Alle Befehle: node ${KIT_FILE} hilfe`].join('\n'))
    const out = json ? print({ error: answer.misuse, problems: [], needsMinimap: ALWAYS_NEEDS }) : ''
    return { out, err, exitCode: 2 }
  }
  const problems = answer.problems ?? []
  const needsMinimap = [...ALWAYS_NEEDS, ...(answer.needsMinimap ?? [])]
  const exitCode = problems.length || answer.failed ? 1 : 0
  if (json) return { out: print({ ...answer.data, problems, needsMinimap }), err: '', exitCode }
  const unread = problems.map(({ file, reason }) => listLine(`${file} ${problemWords[reason]}`))
  const text = [
    answer.text.trimEnd(),
    ...(unread.length ? ['## Nicht lesbar', unread.join('\n')] : []),
    ...(answer.showsNeeds
      ? [['Minimap nötig für:', ...needsMinimap.map(({ name, why }) => `- ${name}: ${why}`)].join('\n')]
      : [])
  ]
  return { out: printable(text.join('\n\n')), err: '', exitCode }
}
