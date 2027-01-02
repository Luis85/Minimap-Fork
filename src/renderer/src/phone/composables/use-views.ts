/**
 * Das Ansichtsregister der Handyseite (remote-control/76): welche Ansicht zu einem Weg gehört. Eine Ansicht hat keine
 * Angaben, sie holt sich alles mit `usePhone`. Eine neue kommt hier dazu; Rahmen und `PhoneApp.vue` bleiben, wie sie sind.
 */
import { computed, type Component } from 'vue'
import AgentList from '../components/agents/AgentList.vue'
import OpenAgent from '../components/agents/OpenAgent.vue'
import CheckApproval from '../components/checks/CheckApproval.vue'
import CheckList from '../components/checks/CheckList.vue'
import OpenAccess from '../components/checks/OpenAccess.vue'
import OpenCheck from '../components/checks/OpenCheck.vue'
import OpenDocument from '../components/checks/OpenDocument.vue'
import OpenGrant from '../components/grants/OpenGrant.vue'
import InboxList from '../components/inbox/InboxList.vue'
import OpenInbox from '../components/inbox/OpenInbox.vue'
import ProjectList from '../components/projects/ProjectList.vue'
import OpenPage from '../components/pages/OpenPage.vue'
import OpenLink from '../components/pages/OpenLink.vue'
import OpenPullTicket from '../components/pulls/OpenPullTicket.vue'
import OpenTicket from '../components/pages/OpenTicket.vue'
import PageList from '../components/pages/PageList.vue'
import OpenFeature from '../components/pulls/OpenFeature.vue'
import OpenPull from '../components/pulls/OpenPull.vue'
import { accessKey, checkKey } from '../checks/check-rows'
import { featureRow } from '../pulls/feature-tree'
import PullList from '../components/pulls/PullList.vue'
import RoadmapScreen from '../components/pulls/RoadmapScreen.vue'
import OpenMap from '../components/sessions/OpenMap.vue'
import OpenSession from '../components/sessions/OpenSession.vue'
import AgentChats from '../components/agent-chats/AgentChats.vue'
import SessionList from '../components/sessions/SessionList.vue'
import SettingsView from '../components/settings/SettingsView.vue'
import OpenForm from '../components/start/OpenForm.vue'
import { linkKey } from '../../../../shared/sessions/chat-links'
import type { Tab } from '../route'
import { agentKey } from './use-agents'
import type { usePhone } from './use-phone'

const lists: Record<Tab, Component> = {
  home: ProjectList,
  chats: SessionList,
  inbox: InboxList,
  pulls: PullList,
  device: SettingsView
}

type Place = Pick<ReturnType<typeof usePhone>, 'navigation' | 'opened' | 'inbox' | 'backlog'>

/** Von oben nach unten: Es gilt die erste, die etwas zu zeigen hat. `key`: Wechselt er, beginnt die Ansicht neu. */
const details: { view: Component; key: (place: Place) => string | undefined }[] = [
  {
    view: OpenLink,
    key: ({ navigation, opened }) => {
      const { link } = navigation.route.value
      const id = opened.session.value?.id
      return link && id && `${id} ${linkKey(link)}`
    }
  },
  {
    view: OpenTicket,
    key: ({ navigation }) => {
      const { page, ticket } = navigation.route.value
      return page && ticket && `${page.id} ${ticket}`
    }
  },
  { view: OpenPage, key: ({ navigation }) => navigation.route.value.page?.id },
  { view: OpenForm, key: ({ opened }) => opened.form.value },
  {
    view: OpenMap,
    // Welcher Chat darin aktiv ist, wechselt; die Karte bleibt stehen (remote-control/308).
    key: ({ navigation, opened }) => (navigation.route.value.map && opened.session.value ? 'map' : undefined)
  },
  { view: OpenGrant, key: ({ navigation }) => navigation.route.value.grant?.request.id },
  { view: OpenSession, key: ({ opened }) => opened.session.value?.id },
  // Ein eigener Check liegt über seinem Pull Request (checks/23).
  {
    view: CheckApproval,
    key: ({ navigation }) => {
      const { check, approving } = navigation.route.value
      return check && approving && `approving ${checkKey(check)}`
    }
  },
  {
    view: OpenDocument,
    key: ({ navigation }) => {
      const { check } = navigation.route.value
      return check?.commit && `${check.commit} ${checkKey(check)}`
    }
  },
  {
    view: OpenCheck,
    key: ({ navigation }) => {
      const { check } = navigation.route.value
      return check && checkKey(check)
    }
  },
  {
    view: OpenPullTicket,
    key: ({ navigation }) => {
      const { pull, ticket } = navigation.route.value
      return pull && ticket && `${pull.id} ${ticket}`
    }
  },
  { view: OpenPull, key: ({ opened }) => opened.pull.value?.id },
  {
    view: OpenFeature,
    key: ({ navigation }) => {
      const { feature } = navigation.route.value
      return feature && featureRow(feature)
    }
  },
  { view: OpenInbox, key: ({ opened }) => opened.inbox.value?.id },
  {
    view: OpenAgent,
    key: ({ navigation }) => {
      const { agent } = navigation.route.value
      return agent && agentKey(agent)
    }
  },
  { view: AgentList, key: ({ navigation }) => (navigation.route.value.agents ? 'agents' : undefined) },
  {
    view: OpenAccess,
    key: ({ navigation }) => {
      const { access } = navigation.route.value
      return access && accessKey(access)
    }
  },
  { view: CheckList, key: ({ navigation }) => (navigation.route.value.checks ? 'checks' : undefined) },
  { view: PageList, key: ({ navigation }) => (navigation.route.value.pages ? 'pages' : undefined) }
]

export function useViews(place: Place) {
  return {
    /** Die Liste des gewählten Reiters. */
    list: computed(() => {
      const tab = place.navigation.route.value.tab
      if (tab === 'pulls' && place.backlog.filter.value.view === 'roadmap') return RoadmapScreen
      return tab === 'chats' && place.inbox.showingAgents.value ? AgentChats : lists[tab]
    }),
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
