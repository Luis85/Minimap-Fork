/**
 * Vorlagenvariablen in Zusatzargumenten und Zusatzvariablen (cli-aufrufe/35, Q17): Sie nehmen nur die Variablen ohne
 * Ticketinhalt (`uses` `cli`: Projekt, Umgebung, Branch, Basis, Anbieter, Modell, Datum, Sprache) über die eine
 * Ersetzung; Variablen aus Ticket oder Feature bleiben als Text stehen, ebenso Unbekanntes. Start und Vorschau nehmen
 * dieselbe Funktion (`filledOverrides` in `composeCall` und `previewCall`).
 *
 * Den Kontext gibt der Aufrufer mit (`PerCall.template`, im Hauptprozess aus dem Schritt des Starts); den Anbieter
 * nimmt sie sonst aus dem Weg. Ohne Kontext bleiben Zusatzargumente und Zusatzvariablen wörtlich, wie vor
 * cli-aufrufe/35: kein Weg bekommt so einen halb gefüllten Wert. Eine bekannte Variable ohne Wert wird leer; ein
 * Zusatzargument, das so leer wird, weist die Prüfung danach ab (`value-invalid`), statt die Folge der Argumente zu
 * verschieben.
 */
import { substitute } from '../template-variables/substitute'
import type { TemplateContext } from '../template-variables/types'
import type { CallPath, PathOverrides } from './types'

/** Der Anbieter einer Session zum Anbieter eines Wegs (`agy` startet Sessions des Anbieters `gemini`). */
const SESSION_PROVIDER: Record<CallPath['provider'], string | undefined> = {
  claude: 'claude',
  codex: 'codex',
  antigravity: 'gemini',
  minimap: undefined
}

/**
 * Die Wege, denen der Start einer Session seinen Kontext gibt (`StartInput.template`), je Anbieter der Session. Nur dort
 * füllt der Aufruf Vorlagenvariablen, und nur dort zeigt die Vorschau sie gefüllt; andere Wege (Chat, Turns, Codex,
 * Proben) nehmen Zusatzargumente und Zusatzvariablen wörtlich.
 */
export const START_CONTEXT_PATHS: Readonly<Record<string, readonly string[]>> = {
  claude: ['claude.background', 'claude.terminal'],
  gemini: ['antigravity.terminal']
}

/** Gibt der Start diesem Weg seinen Kontext? */
export const takesStartContext = (path: string): boolean =>
  Object.values(START_CONTEXT_PATHS).some((paths) => paths.includes(path))

const hasPlaceholder = (text: string) => text.includes('{{')

/** Die Texte, die Vorlagenvariablen nehmen: Zusatzargumente und Werte der Zusatzvariablen. */
const texts = ({ extra, env }: PathOverrides): string[] => [...(extra ?? []), ...(env ?? []).map(({ value }) => value)]

/** Nennen Zusatzargumente oder Zusatzvariablen Branch oder Basis? Nur dann liest der Start dafür Git. */
export const overridesNeedGit = (overrides: PathOverrides): boolean =>
  texts(overrides).some((text) => substitute(text, 'cli', {}).used.some((id) => id === 'branch' || id === 'base'))

/** Die Abweichungen mit gefüllten Zusatzargumenten und Werten der Zusatzvariablen; Namen und Einträge bleiben. */
export function filledOverrides(
  path: Pick<CallPath, 'provider'>,
  overrides: PathOverrides,
  given: TemplateContext | undefined
): PathOverrides {
  const { extra, env } = overrides
  if (!given || !texts(overrides).some(hasPlaceholder)) return overrides
  const context: TemplateContext = { ...given, provider: given.provider ?? SESSION_PROVIDER[path.provider] }
  const fill = (text: string) => (hasPlaceholder(text) ? substitute(text, 'cli', context).text : text)
  return {
    ...overrides,
    ...(extra && { extra: extra.map(fill) }),
    ...(env && { env: env.map((variable) => ({ ...variable, value: fill(variable.value) })) })
  }
}

/**
 * Der Kontext der Vorschau in den Einstellungen: die Umgebung des Fensters, wo es eine hat; was erst der Start kennt
 * (Branch, Basis, Modell, ohne Fenster auch die Umgebung), steht als Platzhalter `<kennung>` wie die Werte je Aufruf.
 */
export function previewTemplate(
  environment: TemplateContext['environment'],
  app: Pick<TemplateContext, 'date' | 'language'>
): TemplateContext {
  return {
    ...app,
    environment: environment ?? { name: '<project>', path: '<environment>' },
    git: { branch: '<branch>', base: '<base>' },
    model: '<model>'
  }
}
