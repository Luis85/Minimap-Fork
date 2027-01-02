/**
 * Die Auswahl für eine neue Session: was der Nutzer änderte, sonst die Vorgaben dieses Geräts zum Angebot des Rechners.
 * Sie bleibt mit dem Text des Formulars stehen, auch nach dem Neuladen (remote-control/449). Steht etwas davon nicht mehr
 * zur Wahl, wartet das Formular, bis der Nutzer neu wählt.
 */
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue'
import type { RemoteOffer } from '../../../../shared/remote'
import { chosen, deviations, lapsedParts, pickedWith, stillKept, type StartChoice } from '../start/start-choice'
import type { ChoicePart, KeptChoice } from '../start-store'
import { usePhone } from './use-phone'
import { useStartDefaults } from './use-start-defaults'

interface Begin {
  /** Wohin sie gehört (`start/choice-place.ts`). */
  at: MaybeRefOrGetter<string>
  /** Womit das Formular beginnt, vor den Vorgaben. */
  begin?: Partial<StartChoice>
  /** Fehlt dieser Anbieter, ist keiner gewählt. */
  exact?: boolean
  /** Der Ordner steht fest, etwa der eines Pull Requests: Er gehört nicht zur Wahl. */
  settled?: boolean
}

/** Eine gewählte Sache, die fehlt: was gewählt war und was jetzt dastünde. */
export interface Lapsed {
  part: ChoicePart
  was: KeptChoice
  now: StartChoice
}

/** Was von der Wahl noch offen bleibt, wenn der Nutzer `part` neu wählt. */
function stillOpen(kept: Partial<StartChoice>, lapsed: ChoicePart[], part: Partial<StartChoice>): Partial<StartChoice> {
  const { provider, model, effort, profile, folder } = kept
  const open = (one: ChoicePart): boolean => lapsed.includes(one) && !(one in part)
  return {
    ...(open('model') && provider !== undefined && { provider }),
    ...(open('model') && model !== undefined && { model }),
    ...(open('effort') && !('model' in part) && effort !== undefined && { effort }),
    ...(open('profile') && profile !== undefined && { profile }),
    ...(open('folder') && folder !== undefined && { folder })
  }
}

export function useStartChoice(
  offer: Readonly<Ref<RemoteOffer | undefined>>,
  { at, begin = {}, exact = false, settled = false }: Begin
) {
  const { defaults } = useStartDefaults()
  const { choices } = usePhone().starts
  const held = computed(() => choices.get(toValue(at)))
  const kept = computed(() => held.value && stillKept(held.value, defaults.value))
  const untouched = computed((): Partial<StartChoice> => ({ ...defaults.value, ...begin }))
  const wanted = computed(() => ({ ...untouched.value, ...kept.value }))
  const choice = computed(() => offer.value && chosen(offer.value, wanted.value, exact))
  const lapsed = computed((): Lapsed[] => {
    const [was, now] = [kept.value, choice.value]
    if (!was || !now) return []
    return lapsedParts(was, now).map((part) => ({ part, was, now }))
  })
  /** Was davon von den Vorgaben abweicht. */
  const differs = computed(() => {
    if (!offer.value || !choice.value) return undefined
    return deviations(offer.value, choice.value, chosen(offer.value, untouched.value, exact))
  })
  function pick(part: Partial<StartChoice>): void {
    const next = { ...wanted.value, ...choice.value, ...part }
    // Was zur neuen Wahl nicht passt, etwa der Aufwand eines anderen Modells, folgt ihr wie bisher.
    const fitting = { ...next, ...(offer.value && chosen(offer.value, next, exact)) }
    const missing = lapsed.value.map((one) => one.part)
    keep({ ...fitting, ...stillOpen(kept.value ?? {}, missing, part) }, pickedWith(held.value?.picked ?? [], part))
  }
  function keep({ folder, ...now }: Partial<StartChoice>, picked: ChoicePart[]): void {
    const { folder: _before, ...rest } = held.value ?? {}
    const placed = !settled && folder && { folder }
    choices.set(toValue(at), { ...rest, ...now, ...placed, picked, settings: defaults.value })
  }
  /** Nimmt, was jetzt dasteht. */
  function accept(): void {
    if (choice.value) keep(choice.value, held.value?.picked ?? [])
  }
  return { choice, differs, lapsed, pick, accept }
}
