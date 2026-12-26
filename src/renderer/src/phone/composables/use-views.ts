/**
 * Das Ansichtsregister der Handyseite (remote-control/76): welche Ansicht zu einem Weg gehört. Eine Ansicht hat keine
 * Angaben, sie holt sich alles mit `usePhone`. Eine neue kommt hier dazu; Rahmen und `PhoneApp.vue` bleiben, wie sie sind.
 */
import { computed, type Component } from 'vue'
import OpenPull from '../components/pulls/OpenPull.vue'
import PullList from '../components/pulls/PullList.vue'
import OpenMap from '../components/sessions/OpenMap.vue'
import OpenSession from '../components/sessions/OpenSession.vue'
import SessionList from '../components/sessions/SessionList.vue'
import SettingsView from '../components/settings/SettingsView.vue'
import OpenForm from '../components/start/OpenForm.vue'
import type { Tab } from '../route'
import type { usePhone } from './use-phone'

const lists: Record<Tab, Component> = { chats: SessionList, pulls: PullList, device: SettingsView }

type Place = Pick<ReturnType<typeof usePhone>, 'navigation' | 'opened'>

/** Von oben nach unten: Es gilt die erste, die etwas zu zeigen hat. `key`: Wechselt er, beginnt die Ansicht neu. */
const details: { view: Component; key: (place: Place) => string | undefined }[] = [
  { view: OpenForm, key: ({ opened }) => opened.form.value },
  {
    view: OpenMap,
    key: ({ navigation, opened }) => (navigation.route.value.map ? opened.session.value?.id : undefined)
  },
  { view: OpenSession, key: ({ opened }) => opened.session.value?.id },
  { view: OpenPull, key: ({ opened }) => opened.pull.value?.id }
]

export function useViews(place: Place) {
  return {
    /** Die Liste des gewählten Reiters. */
    list: computed(() => lists[place.navigation.route.value.tab]),
    /** Was darüber offen ist. */
    detail: computed(() => {
      for (const { view, key } of details) {
        const own = key(place)
        if (own !== undefined) return { view, key: own }
      }
      return undefined
    })
  }
}
