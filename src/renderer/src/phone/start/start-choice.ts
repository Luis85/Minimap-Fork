/** Die Auswahl für eine neue Session: was davon im Angebot des Rechners steht, sonst dessen Vorgabe. */
import type { RemoteText } from '../../../../shared/i18n/remote'
import type { RemoteOffer, RemoteProvider, RemoteStart } from '../../../../shared/remote'
import { MAX_NATIVE_REFERENCES } from '../../../../shared/sessions/native-context'
import type { StartProblem } from '../api/starts'
import type { StartDefaults } from '../defaults-store'
import type { ChoicePart, KeptChoice } from '../start-store'

export type StartChoice = Pick<RemoteStart, 'provider' | 'model' | 'effort' | 'profile'> & {
  /** Den Worktree eines Pull Requests wählt man nicht: Dort beginnt das Formular. */
  folder: 'main' | 'worktree' | 'idea'
}

/** Womit das Formular beginnt: bei einer Fortsetzung mit dem Anbieter der Vorlage. */
export const startingWith = (source: { provider: string } | undefined): Partial<StartChoice> =>
  source ? { provider: source.provider } : {}

/**
 * Der gewählte Anbieter, solange er bereit ist, sonst der erste bereite. `bound`: ohne Ausweichen, damit ein Verlauf
 * nicht ungefragt an einen anderen Anbieter geht.
 */
function providerFor(
  { providers }: RemoteOffer,
  wanted: string | undefined,
  bound: boolean
): RemoteProvider | undefined {
  const ready = providers.filter(({ state }) => state === 'ready')
  return ready.find(({ id }) => id === wanted) ?? (bound ? undefined : ready[0])
}

/** Das Angebot nennt die Rechte aufsteigend; ohne Wahl gilt das letzte, das noch fragt. „Alles erlauben“ nie von selbst. */
const profileFor = ({ profiles }: RemoteProvider, wanted: StartChoice['profile'] | undefined) =>
  profiles.find((item) => item === wanted) ?? profiles.findLast((item) => item !== 'allow-all')

/** Ein Aufwand gehört zu seinem Modell: Nur beim selben Modell bleibt auch „Anbieterstandard“ gewählt. */
function effortFor(
  { id }: RemoteProvider,
  model: RemoteProvider['models'][number],
  { provider, model: wanted, effort }: Partial<StartChoice>
): StartChoice['effort'] {
  if (id !== provider || model.id !== wanted || effort === undefined) return model.defaultEffort
  return effort === null || model.efforts.includes(effort) ? effort : model.defaultEffort
}

/** Behält, was noch geht. Ohne bereiten Anbieter, mit `bound` ohne den gewählten, steht keine Wahl fest. */
export function chosen(offer: RemoteOffer, wanted: Partial<StartChoice> = {}, bound = false): StartChoice | undefined {
  const drafting = wanted.folder === 'idea' ? draftingWith(offer, bound ? wanted.provider : undefined) : undefined
  const provider = providerFor(drafting ?? offer, wanted.provider, bound)
  const model = provider?.models.find(({ id }) => id === wanted.model) ?? provider?.models[0]
  const profile = provider && profileFor(provider, wanted.profile)
  if (!provider || !model || !profile) return undefined
  return {
    provider: provider.id,
    model: model.id,
    effort: effortFor(provider, model, wanted),
    profile,
    folder: drafting ? 'idea' : offer.worktree && wanted.folder === 'worktree' ? 'worktree' : 'main'
  }
}

/** Was gewählt war und nicht mehr zur Wahl steht. Der Aufwand gehört zum Modell und fehlt mit ihm. */
export function lapsedParts(kept: Partial<StartChoice>, choice: StartChoice): ChoicePart[] {
  const isOther = (key: keyof StartChoice): boolean => kept[key] !== undefined && kept[key] !== choice[key]
  const model: ChoicePart[] = isOther('provider') || isOther('model') ? ['model'] : isOther('effort') ? ['effort'] : []
  return [...model, ...(['profile', 'folder'] as const).filter(isOther)]
}

/** Was von der gemerkten Wahl noch gilt: Eine seitdem geänderte Einstellung ersetzt, was nicht selbst gewählt ist. */
export function stillKept(kept: KeptChoice, defaults: StartDefaults): Partial<StartChoice> {
  const { settings = {}, picked = [] } = kept
  const stays = (part: ChoicePart, ...keys: (keyof StartDefaults)[]): boolean =>
    picked.includes(part) || keys.every((key) => settings[key] === defaults[key])
  const { provider, model, effort, profile, folder } = kept
  const isModel = stays('model', 'provider', 'model')
  return {
    ...(isModel && provider !== undefined && { provider }),
    ...(isModel && model !== undefined && { model }),
    ...((isModel || picked.includes('effort')) && stays('effort', 'effort') && effort !== undefined && { effort }),
    ...(stays('profile', 'profile') && profile !== undefined && { profile }),
    ...(stays('folder', 'folder') && folder !== undefined && { folder })
  }
}

/** Was mit dieser Änderung selbst gewählt ist. */
export const pickedWith = (picked: readonly ChoicePart[], part: Partial<StartChoice>): ChoicePart[] =>
  (['model', 'effort', 'profile', 'folder'] as const).filter(
    (one) => picked.includes(one) || one in part || (one === 'effort' && 'model' in part)
  )

/** Worin die Wahl von dem abweicht, womit das Formular ohne sie begönne. */
export interface Deviations {
  model: boolean
  effort: boolean
  profile: boolean
}
/** Ein anderes Modell bringt seinen Aufwand mit: Der weicht erst ab, wenn ihn jemand anders wählt. */
export function deviations(offer: RemoteOffer, choice: StartChoice, usual: StartChoice | undefined): Deviations {
  if (!usual) return { model: true, effort: false, profile: false }
  const { provider, model } = choice
  return {
    model: provider !== usual.provider || model !== usual.model,
    effort: choice.effort !== chosen(offer, { ...usual, provider, model })?.effort,
    profile: choice.profile !== usual.profile
  }
}

/** Das Angebot für eine Idee: Ihr Agent schreibt Plan und Tickets, ein Anbieter, der nur lesen darf, hilft ihr nicht. */
export const writing = (offer: RemoteOffer): RemoteOffer => ({
  ...offer,
  providers: offer.providers
    .map((provider) => ({ ...provider, profiles: provider.profiles.filter((profile) => profile !== 'read-only') }))
    .filter(({ state, profiles }) => state !== 'ready' || profiles.length > 0)
})

/** Das Angebot für eine Idee, wenn hier eine entstehen kann; `provider`: nur mit diesem. */
export function draftingWith(offer: RemoteOffer, provider?: string): RemoteOffer | undefined {
  const open = writing(offer)
  const ready = open.providers.some(({ id, state }) => state === 'ready' && (!provider || id === provider))
  return offer.worktree && ready ? open : undefined
}

/** Der Grund als Satz, mit dem Worktree, der dabei entstand und bleibt. */
export function startProblemText({ reason, worktree, referenceCount }: StartProblem, words: RemoteText): string {
  const why =
    referenceCount === undefined
      ? words.startProblem[reason]
      : words.tooManyReferences(referenceCount, MAX_NATIVE_REFERENCES)
  return worktree === undefined ? why : `${why} ${words.worktreeKept(worktree)}`
}
