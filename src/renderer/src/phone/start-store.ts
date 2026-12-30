/**
 * Der Start, der gerade läuft oder dessen Ausgang offen ist (remote-control/296). Im `localStorage`: iOS beendet die App
 * auf dem Homescreen, sobald man sie verlässt, und der `sessionStorage` ist dann leer. Mit dem Zugang verschwindet er.
 */
import * as v from 'valibot'
import { MESSAGE_LIMIT, remoteProfile } from '../../../shared/remote'
import { handoverParts } from '../../../shared/sessions/session-handover'
import { startDefaults } from './defaults-store'

/** Was sich einzeln wählen lässt. Ein Modell steht mit seinem Anbieter da und bringt seinen Aufwand mit. */
const choiceParts = ['model', 'effort', 'profile', 'folder'] as const
export type ChoicePart = (typeof choiceParts)[number]

/** Was in einem Startformular gewählt ist. Es gehört zu seinem Text und bleibt so lange wie er (remote-control/449). */
export const keptChoice = v.object({
  provider: v.exactOptional(v.string()),
  model: v.exactOptional(v.string()),
  effort: v.exactOptional(v.nullable(v.string())),
  profile: v.exactOptional(remoteProfile),
  folder: v.exactOptional(v.picklist(['main', 'worktree', 'idea'])),
  /** Nur in „Neue Idee“ (`ideaPlace`). */
  project: v.exactOptional(v.string()),
  /** Was davon der Nutzer hier selbst wählte; der Rest kam aus den Einstellungen. */
  picked: v.exactOptional(v.array(v.picklist(choiceParts))),
  /** Die Einstellungen zu dieser Wahl: Ändert der Nutzer eine, gilt sie statt des Rests. */
  settings: v.exactOptional(startDefaults),
  /** Was eine Fortsetzung aus dem Verlauf mitnimmt. */
  parts: v.exactOptional(handoverParts)
})
export type KeptChoice = v.InferOutput<typeof keptChoice>

const keptStart = v.object({
  request: v.pipe(v.string(), v.uuid()),
  /** Das Formular, aus dem er kam; dort steht sein Text wieder, wenn nichts daraus wird. */
  form: v.string(),
  prompt: v.pipe(v.string(), v.maxLength(MESSAGE_LIMIT)),
  /** Fingerabdruck des ganzen Auftrags, ohne Inhalte; fehlt bei einem Start von vor remote-control/449. */
  print: v.optional(v.string()),
  /** Was in dem Formular gewählt ist, je Projekt (`start/choice-place.ts`). */
  choices: v.fallback(v.array(v.tuple([v.string(), keptChoice])), []),
  /** Er kam aus „Neue Idee“. */
  idea: v.fallback(v.optional(v.literal(true)), undefined),
  /** Was außer dem Text mitging. Bilder und Dateien überstehen kein Neuladen, Einträge aus Minimap nur mit dem Text. */
  attached: v.fallback(v.optional(v.picklist(['files', 'mentions'])), undefined)
})
export type KeptStart = v.InferOutput<typeof keptStart>

const KEY = 'minimap-start'

export function storedStart(): KeptStart | undefined {
  try {
    const read = v.safeParse(keptStart, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

/** Ohne `value` vergisst das Gerät ihn. */
export function storeStart(value?: KeptStart): void {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch {
    // Behält der Browser nichts, steht ein begonnener Chat nach dem Neuladen erst in der Liste, wenn er läuft.
  }
}
