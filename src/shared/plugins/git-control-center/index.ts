import { gitCenterLink as de } from '../../i18n/de/git-center-link'
import { gitCenterLink as en } from '../../i18n/en/git-center-link'
import { definePlugin } from '../define'

/** Die optionale Hauptseite nutzt dieselben Lesebefehle wie die feste Git-Leiste. */
export const gitControlCenterPlugin = definePlugin({
  id: 'git-control-center',
  title: (m) => m.gitCenter.title,
  uses: ['git'],
  messages: { de: { gitCenter: de }, en: { gitCenter: en } },
  settings: {},
  menuCommands: {},
  pages: { gitControlCenter: { title: (m) => m.gitCenter.title } },
  events: []
})
