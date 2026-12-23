import { logRules } from '../../sessions/log-policy'
import { definePlugin } from '../define'
import * as v from 'valibot'
import { harnessDetailsLink as de } from '../../i18n/de/harness-details-link'
import { harnessDetailsLink as en } from '../../i18n/en/harness-details-link'
export const harnessDetailsPlugin = definePlugin({
  id: 'harness-details',
  title: (m) => m.harnessDetails.title,
  messages: { de: { harnessDetails: de }, en: { harnessDetails: en } },
  settings: {
    alwaysSaveLogs: v.optional(v.boolean(), false),
    harnessRules: v.optional(logRules, () => ({ global: [], projects: [] }))
  },
  settingLabels: (m) => ({ alwaysSaveLogs: m.harnessDetails.alwaysSave }),
  menuCommands: {},
  pages: { harnessDetails: { hidden: true, title: (m) => m.harnessDetails.title } },
  events: []
})
