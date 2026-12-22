import { definePlugin } from '../define'
import { harnessDetails as de } from '../../i18n/de/harness-details'
import { harnessDetails as en } from '../../i18n/en/harness-details'
export const harnessDetailsPlugin = definePlugin({
  id: 'harness-details',
  title: (m) => m.harnessDetails.title,
  messages: { de: { harnessDetails: de }, en: { harnessDetails: en } },
  settings: {},
  menuCommands: {},
  pages: { harnessDetails: { hidden: true } },
  events: []
})
