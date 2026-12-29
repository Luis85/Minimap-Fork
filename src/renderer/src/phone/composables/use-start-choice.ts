/** Die Auswahl für eine neue Session: was der Nutzer änderte, sonst die Vorgaben dieses Geräts zum Angebot des Rechners. */
import { computed, ref, type Ref } from 'vue'
import type { RemoteOffer } from '../../../../shared/remote'
import { chosen, deviations, type StartChoice } from '../start/start-choice'
import { useStartDefaults } from './use-start-defaults'

interface Begin {
  /** Womit das Formular beginnt, vor den Vorgaben. */
  begin?: Partial<StartChoice>
  /** Fehlt dieser Anbieter, ist keiner gewählt. */
  exact?: boolean
  /** Der Ordner steht im Formular zur Wahl; sonst gilt immer der aus den Einstellungen (remote-control/284). */
  placed?: boolean
}

export function useStartChoice(
  offer: Readonly<Ref<RemoteOffer | undefined>>,
  { begin = {}, exact = false, placed = false }: Begin = {}
) {
  const { defaults } = useStartDefaults()
  const picked = ref<Partial<StartChoice>>()
  const placing = (now: Partial<StartChoice>): Partial<StartChoice> => {
    if (placed) return now
    const { folder = 'main' } = defaults.value
    return { ...now, folder }
  }
  const untouched = computed(() => placing({ ...defaults.value, ...begin }))
  const wanted = computed(() => (picked.value ? placing(picked.value) : untouched.value))
  const choice = computed(() => offer.value && chosen(offer.value, wanted.value, exact))
  /** Was davon von den Vorgaben abweicht. */
  const differs = computed(() => {
    if (!offer.value || !choice.value) return undefined
    return deviations(offer.value, choice.value, chosen(offer.value, untouched.value, exact))
  })
  function pick(part: Partial<StartChoice>): void {
    picked.value = { ...wanted.value, ...choice.value, ...part }
  }
  return { choice, differs, pick }
}
