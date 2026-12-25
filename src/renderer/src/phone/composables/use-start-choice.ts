/** Die Auswahl für eine neue Session: was der Nutzer änderte, sonst die Vorgabe zum Angebot des Rechners. */
import { computed, ref, type Ref } from 'vue'
import type { RemoteOffer } from '../../../../shared/remote'
import { chosen, type StartChoice } from '../start-choice'

/** `begin`: womit das Formular beginnt. `exact`: Fehlt dieser Anbieter, ist keiner gewählt. */
export function useStartChoice(
  offer: Readonly<Ref<RemoteOffer | undefined>>,
  begin: Partial<StartChoice> = {},
  exact = false
) {
  const wanted = ref(begin)
  const choice = computed(() => offer.value && chosen(offer.value, wanted.value, exact))
  function pick(part: Partial<StartChoice>): void {
    wanted.value = { ...wanted.value, ...choice.value, ...part }
  }
  return { choice, pick }
}
