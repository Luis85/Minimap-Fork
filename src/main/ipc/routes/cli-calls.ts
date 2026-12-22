/**
 * Die CLI-Aufrufe für das Fenster (cli-aufrufe/08, 29): Vorschau, Ändern und Zurücksetzen der Abweichungen je Weg und
 * der Abbildung seiner Profile. Der
 * Vertrag nimmt nur Fenster an; jede Änderung geht als `cli-calls.changed` an alle offenen Seiten und wirkt auf den
 * nächsten Start.
 */
import type { CliCallOverrides } from '../../cli-calls'
import { cliCalls as contract } from '../../../shared/contract/cli-calls'
import { broadcaster } from '../../page/publish'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'
import type { ProfilePreview } from '../../../shared/cli-calls/profile-preview'
import { previewTemplate, takesStartContext } from '../../../shared/cli-calls/template'
import { processLanguage } from '../../../shared/i18n/current'
import { isoDay } from '../../../shared/template-variables/app'
import { environmentContext } from '../../../shared/template-variables/environment'
import type { CallValue, CallValues, PathOverrides, ProfileSource } from '../../../shared/cli-calls/types'

const plainValue = (value: CallValue) =>
  typeof value === 'string'
    ? value
    : typeof value.value === 'string'
      ? { value: value.value }
      : { value: [...value.value] }

const plainMapped = (value: CallValue | ProfileSource) =>
  typeof value === 'object' && 'source' in value ? { source: value.source } : plainValue(value)

/** Die Abbildung der Profile als einfache Daten; Nutzerregeln bleiben Quelle. */
const plainProfiles = (profiles: readonly ProfilePreview[]) =>
  profiles.map(({ rows, ...profile }) => ({
    ...profile,
    rows: rows.map((row) => ({ ...row, default: plainMapped(row.default), value: plainMapped(row.value) }))
  }))

const plainValues = (values: CallValues) =>
  Object.fromEntries(Object.entries(values).map(([id, value]) => [id, plainValue(value)]))

/** Die Abweichungen als einfache Daten für den Vertrag. */
const plain = ({ entries, extra, env, profiles }: PathOverrides) => ({
  ...(entries && { entries: plainValues(entries) }),
  ...(extra && { extra: [...extra] }),
  ...(env && { env: env.map((variable) => ({ ...variable })) }),
  ...(profiles && {
    profiles: Object.fromEntries(Object.entries(profiles).map(([id, values]) => [id, plainValues(values ?? {})]))
  })
})

export function routeCliCalls(
  router: AppRouter,
  overrides: CliCallOverrides,
  registry: Pick<WindowRegistry, 'pages' | 'environmentOf'>
): Disposable {
  const broadcast = broadcaster(() => registry.pages())
  const unfollow = overrides.onChanged((paths) => broadcast(contract.changed, { paths: [...paths] }))
  const area = router.area(contract, {
    preview({ path, profile, shell }, sender) {
      // Vorlagenvariablen mit der Umgebung des Fensters, was erst der Start kennt als Platzhalter (cli-aufrufe/35); nur
      // auf Wegen, denen der Start seinen Kontext gibt, sonst zeigt die Vorschau den Text, den der Aufruf bekommt.
      const environment = registry.environmentOf(sender)?.path
      const app = { date: isoDay(new Date()), language: processLanguage() }
      const template = takesStartContext(path)
        ? previewTemplate(environment ? environmentContext(environment) : undefined, app)
        : undefined
      const preview = overrides.preview(path, profile && { id: profile, shell }, template)
      if ('reason' in preview) return preview
      return { preview, overrides: plain(overrides.of(path)), profiles: plainProfiles(overrides.profiles(path)) }
    },
    setOverride: ({ path, change }) => overrides.set(path, change),
    resetOverride: (target) => overrides.reset(target)
  })
  return {
    dispose() {
      unfollow()
      area.dispose()
    }
  }
}
