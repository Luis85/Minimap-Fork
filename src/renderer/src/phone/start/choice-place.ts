/**
 * Wohin eine gewählte Vorgabe gehört (remote-control/449): zu dem Formular und dem Projekt, in dem sie gewählt wurde. Der
 * Text von „Neue Session“ und „Neue Idee“ wandert zwischen Projekten mit, die Wahl nicht: Sonst gälten Rechte dort, wo
 * sie niemand erteilt hat.
 */
import type { RemoteStart } from '../../../../shared/remote'
import type { StartDefaults } from '../defaults-store'
import type { KeptChoice } from '../start-store'

/** Formulare ohne eigene Kennung; mit einem Leerzeichen beginnt keine Kennung. */
const SHARED = ' '

/** `form`: die fortgesetzte Session oder der Pull Request, sonst leer; deren Projekt steht fest. */
export const choicePlace = (form: string, project: string, idea: boolean): string =>
  form || `${SHARED}${idea ? 'idea' : 'list'} ${project}`

/** Wo steht, welches Projekt in „Neue Idee“ gewählt ist; `named`: das der Seite, aus dem sie aufging. */
export const ideaPlace = (named = ''): string => `${SHARED}idea in ${named}`

const belongs = (place: string, form: string): boolean => (form ? place === form : place.startsWith(SHARED))

/** Was in diesem Formular gewählt ist, je Projekt. */
export const choicesOf = (choices: ReadonlyMap<string, KeptChoice>, form: string): [string, KeptChoice][] =>
  [...choices].filter(([place]) => belongs(place, form))

/** Mit dem Text eines Formulars geht auch, was dazu gewählt war. */
export function forgetChoices(choices: Map<string, KeptChoice>, form: string): void {
  for (const [place] of choicesOf(choices, form)) choices.delete(place)
}

interface Sent {
  form: string
  /** Der Auftrag begann als Idee, im Projekt dieses Namens. */
  named: string | undefined
  settings: StartDefaults
}

/** Womit ein Auftrag hinausging, dort, wo es gewählt wurde. Was davon selbst gewählt war, steht schon in `choices`. */
export function sentChoices(
  choices: ReadonlyMap<string, KeptChoice>,
  { provider, model, effort, profile, folder, project, source }: Omit<RemoteStart, 'request'>,
  { form, named, settings }: Sent
): [string, KeptChoice][] {
  const place = choicePlace(form, project, named !== undefined)
  const choice: KeptChoice = {
    ...choices.get(place),
    ...{ provider, model, effort, profile, settings },
    ...(typeof folder === 'string' && folder !== 'branch' && { folder }),
    ...(source && { parts: source.parts })
  }
  return [[place, choice], ...(named === undefined ? [] : [[ideaPlace(named), { project }] as [string, KeptChoice]])]
}
