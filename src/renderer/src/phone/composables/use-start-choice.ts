/**
 * Die Auswahl für eine neue Session: was der Nutzer änderte, sonst die Vorgaben dieses Geräts zum Angebot des Rechners.
 * Sie bleibt mit dem Text des Formulars stehen, auch nach dem Neuladen (remote-control/449). Steht etwas davon nicht mehr
 * zur Wahl, wartet das Formular, bis der Nutzer neu wählt.
 */
import { computed, toValue, type MaybeRefOrGetter, type Ref } from 'vue'
import type { RemoteOffer } from '../../../../shared/remote'
import { chosen, deviations, lapsedParts, type LapsedPart, type StartChoice } from '../start/start-choice'
import type { KeptChoice } from '../start-store'
import { usePhone } from './use-phone'
import { useStartDefaults } from './use-start-defaults'

interface Begin {
  /** Wohin sie gehört (`start/choice-place.ts`). */
  at: MaybeRefOrGetter<string>
  /** Womit das Formular beginnt, vor den Vorgaben. */
  begin?: Partial<StartChoice>
  /** Fehlt dieser Anbieter, ist keiner gewählt. */
  exact?: boolean
  /** Der Ordner steht im Formular zur Wahl; sonst gilt immer der aus den Einstellungen (remote-control/284). */
  placed?: boolean
}

/** Eine gewählte Sache, die fehlt: was gewählt war und was jetzt dastünde. */
export interface Lapsed {
  part: LapsedPart
  was: KeptChoice
  now: StartChoice
}

/** Was von der Wahl noch offen bleibt, wenn der Nutzer `part` neu wählt. */
function stillOpen(kept: KeptChoice, lapsed: LapsedPart[], part: Partial<StartChoice>): KeptChoice {
  const { provider, model, effort, profile, folder } = kept
  const open = (one: LapsedPart): boolean => lapsed.includes(one) && !(one in part)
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
  { at, begin = {}, exact = false, placed = false }: Begin
) {
  const { defaults } = useStartDefaults()
  const { choices } = usePhone().starts
  const kept = computed(() => choices.get(toValue(at)))
  const placing = (now: Partial<StartChoice>): Partial<StartChoice> => {
    if (placed) return now
    const { folder = 'main' } = defaults.value
    return { ...now, folder }
  }
  const untouched = computed(() => placing({ ...defaults.value, ...begin }))
  const wanted = computed(() => (kept.value ? placing({ ...untouched.value, ...kept.value }) : untouched.value))
  const choice = computed(() => offer.value && chosen(offer.value, wanted.value, exact))
  const lapsed = computed((): Lapsed[] => {
    const [was, now] = [kept.value, choice.value]
    if (!was || !now) return []
    const { folder, ...rest } = was
    // Steht der Ordner hier nicht zur Wahl, fehlt er nur, solange die Einstellung ihn noch will.
    const isMeant = placed || folder === untouched.value.folder
    return lapsedParts(folder && isMeant ? { ...rest, folder } : rest, now).map((part) => ({ part, was, now }))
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
    keep({ ...fitting, ...stillOpen(kept.value ?? {}, missing, part) })
  }
  /** Der Ordner aus den Einstellungen gehört nicht zur Wahl. */
  function keep({ folder, ...now }: Partial<StartChoice>): void {
    choices.set(toValue(at), { ...kept.value, ...now, ...(placed && folder && { folder }) })
  }
  /** Nimmt, was jetzt dasteht. */
  function accept(): void {
    if (choice.value) choices.set(toValue(at), { ...kept.value, ...choice.value })
  }
  return { choice, differs, lapsed, pick, accept }
}
