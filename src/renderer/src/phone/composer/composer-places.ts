/**
 * Die Orte des Eingabefelds (remote-control/288): wohin eine Nachricht geht, was am Feld steht und unter welchem
 * Schlüssel der angefangene Text liegt. `ComposerDock.vue` liest die Tabelle; gesendet wird in den Bausteinen des Orts.
 */
import type { remoteText } from '../../../../shared/i18n/remote'

type Text = ReturnType<typeof remoteText>
type Word = (text: Text) => string
/** Über dem Text: wo und wofür. */
export type ComposerAbove = 'folder' | 'spot' | 'later'
/** Unter dem Text: wohin und womit, als Zeichen (remote-control/283). `target`: der Weg zu einer laufenden Session. */
export type ComposerBelow = 'target' | 'project' | 'contact' | 'start' | 'access' | 'split' | 'pull' | 'deny' | 'type'

interface ComposerPlace {
  /** Ein neuer Chat, eine neue Unterhaltung, der Agent einer Unterhaltung, die Session selbst oder ihre offene Frage. */
  to: 'chat' | 'talk' | 'agent' | 'session' | 'request'
  /** Für Vorleser. */
  name: Word
  /** Im leeren Feld. */
  empty: Word
  /** Das Wort des Knopfs; `arrow` zeigt nur den Pfeil, `none`: Der Text nimmt einen anderen Weg. */
  button: Word | 'arrow' | 'none'
  /** Nimmt Bilder und Dateien. */
  files: boolean
  /** Leer und ohne Fokus nur eine Zeile. */
  rests: boolean
  above: readonly ComposerAbove[]
  below: readonly ComposerBelow[]
  /** Der Schlüssel des Entwurfs. `id`: der Chat, Pull Request, die Unterhaltung oder die Frage. */
  draft: (id: string) => string
}

const same = (id: string): string => id
/** Die angefangene Antwort auf eine Frage liegt neben dem Auftrag an dieselbe Session. */
export const answerKey = (id: string): string => `${id} answer`
/** Was aus Zweigen der Mindmap entsteht: `id` ist der Chat, der darin gerade aktiv ist. */
export const treeForm = (id: string): string => `tree ${id}`
const message: Word = (text) => text.placeholder
const order: Word = (text) => text.prompt
const own: Word = (text) => text.ownAnswer
const thought: Word = (text) => text.tree.thought
const reply: Word = (text) => text.reply
const branch: Word = (text) => text.branchOff
const start = {
  to: 'chat',
  name: order,
  button: 'arrow',
  files: true,
  rests: true,
  above: [],
  below: ['target', 'start'],
  draft: same
} as const
const talk = { to: 'agent', button: 'arrow', files: false, rests: true, above: [] } as const
const chat = {
  to: 'session',
  name: message,
  empty: message,
  button: 'arrow',
  files: true,
  rests: true,
  draft: same
} as const
const terminal = { to: 'session', files: false, rests: false, above: [], below: ['type'], draft: same } as const

export const COMPOSER_PLACES = {
  list: { ...start, empty: (text) => text.newChat, draft: () => '' },
  pull: { ...start, empty: (text) => text.newSession },
  'pull-question': { ...start, name: own, empty: own, button: reply },
  form: { ...start, empty: message, rests: false, above: ['folder'], below: ['start'] },
  letter: {
    ...talk,
    to: 'talk',
    name: order,
    empty: (text) => text.inbox.begin,
    below: ['target', 'project', 'contact'],
    draft: () => 'inbox'
  },
  talk: { ...talk, name: message, empty: message, below: ['target', 'contact'], draft: same },
  'talk-question': { ...talk, name: reply, empty: reply, below: ['target'], draft: answerKey },
  chat: { ...chat, above: ['later'], below: ['access', 'pull'] },
  branch: { ...chat, to: 'chat', empty: thought, button: branch, above: ['spot'], below: ['access'] },
  linked: { ...chat, above: [], below: [] },
  question: {
    to: 'request',
    name: own,
    empty: own,
    button: reply,
    files: false,
    rests: false,
    above: [],
    below: ['deny'],
    draft: answerKey
  },
  terminal: { ...terminal, name: message, empty: message, button: 'arrow' },
  'busy-terminal': { ...terminal, name: (text) => text.type, empty: (text) => text.type, button: 'none' },
  /** Die Session, die in der Mindmap aktiv ist (remote-control/308). */
  map: { ...chat, above: [], below: ['split'] },
  'map-branch': { ...chat, to: 'chat', empty: thought, button: branch, above: ['spot'], below: [] },
  concept: { ...start, name: thought, empty: thought, files: false, below: [], draft: treeForm }
} as const satisfies Record<string, ComposerPlace>
export type ComposerPlaceName = keyof typeof COMPOSER_PLACES

/** Was gerade anders heißt als in der Tabelle. */
export interface ComposerWords {
  name: string
  empty: string
  button: string | undefined
}
export function composerWords(at: ComposerPlaceName, text: Text, now: Partial<ComposerWords> = {}): ComposerWords {
  const { name, empty, button }: ComposerPlace = COMPOSER_PLACES[at]
  return {
    name: now.name ?? name(text),
    empty: now.empty ?? empty(text),
    button: now.button ?? (typeof button === 'string' ? undefined : button(text))
  }
}
