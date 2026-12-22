import { githubCenter as de } from '../../i18n/de/github-center'
import { githubCenter as en } from '../../i18n/en/github-center'
import { definePlugin } from '../define'

/** Die GitHub-Ansicht nutzt die Projektbindung und alle Freigaben der PR-Erweiterung. */
export const githubControlCenterPlugin = definePlugin({
  id: 'github-control-center',
  title: (m) => m.githubCenter.title,
  uses: ['pull-requests'],
  messages: { de: { githubCenter: de }, en: { githubCenter: en } },
  settings: {},
  menuCommands: {},
  pages: { githubControlCenter: {} },
  events: []
})
