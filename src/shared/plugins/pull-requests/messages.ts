/** Die Texte der Erweiterung `pull-requests`, getrennt von ihren Daten (performance/10, `../messages.ts`). */
import { pullRequestsLink as de } from '../../i18n/de/pull-requests-link'
import { pullRequestsLink as en } from '../../i18n/en/pull-requests-link'
import { pullRequestReasons as reasonsDe } from '../../i18n/de/pull-request-reasons'
import { pullRequestReasons as reasonsEn } from '../../i18n/en/pull-request-reasons'
import { pluginMessages } from '../define'

export const pullRequestsMessages = pluginMessages({
  de: { pullRequests: de, pullRequestReasons: reasonsDe },
  en: { pullRequests: en, pullRequestReasons: reasonsEn }
})
