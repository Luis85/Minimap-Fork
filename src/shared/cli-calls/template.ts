/**
 * Vorlagenvariablen in Zusatzargumenten und Zusatzvariablen (cli-aufrufe/35, Q17): Sie nehmen nur die Variablen ohne
 * Ticketinhalt (`uses` `cli`: Projekt, Umgebung, Branch, Basis, Anbieter, Modell, Datum, Sprache) über die eine
 * Ersetzung; Variablen aus Ticket oder Feature bleiben als Text stehen, ebenso Unbekanntes. Start und Vorschau nehmen
 * dieselbe Funktion (`filledOverrides` in `composeCall` und `previewCall`).
 *
 * Den Kontext gibt der Aufrufer mit (`PerCall.template`); den Anbieter nimmt sie sonst aus dem Weg, Datum und Sprache
 * vom Rechner und vom Prozess. Eine bekannte Variable ohne Wert wird leer; ein Zusatzargument, das so leer wird, weist
 * die Prüfung danach ab (`value-invalid`), statt die Folge der Argumente zu verschieben.
 */
import { processLanguage } from '../i18n/current'
import { isoDay } from '../template-variables/app'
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

const hasPlaceholder = (text: string) => text.includes('{{')

/** Die Abweichungen mit gefüllten Zusatzargumenten und Werten der Zusatzvariablen; Namen und Einträge bleiben. */
export function filledOverrides(
  path: Pick<CallPath, 'provider'>,
  overrides: PathOverrides,
  given: TemplateContext | undefined
): PathOverrides {
  const { extra, env } = overrides
  if (!extra?.some(hasPlaceholder) && !env?.some((variable) => hasPlaceholder(variable.value))) return overrides
  const context: TemplateContext = {
    ...given,
    provider: given?.provider ?? SESSION_PROVIDER[path.provider],
    date: given?.date ?? isoDay(new Date()),
    language: given?.language ?? processLanguage()
  }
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
export function previewTemplate(environment: TemplateContext['environment']): TemplateContext {
  return {
    environment: environment ?? { name: '<project>', path: '<environment>' },
    git: { branch: '<branch>', base: '<base>' },
    model: '<model>'
  }
}
