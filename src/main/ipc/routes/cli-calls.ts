/**
 * Die CLI-Aufrufe für das Fenster (cli-aufrufe/08): Vorschau, Ändern und Zurücksetzen der Abweichungen je Weg. Der
 * Vertrag nimmt nur Fenster an; jede Änderung geht als `cli-calls.changed` an alle offenen Seiten und wirkt auf den
 * nächsten Start.
 */
import type { CliCallOverrides } from '../../cli-calls'
import { cliCalls as contract } from '../../../shared/contract/cli-calls'
import { broadcaster } from '../../page/publish'
import type { Disposable } from '../../ports/disposable'
import type { WindowRegistry } from '../../ports/window-registry'
import type { AppRouter } from '../sender'
import type { CallValue, PathOverrides } from '../../../shared/cli-calls/types'

const plainValue = (value: CallValue) =>
  typeof value === 'string'
    ? value
    : typeof value.value === 'string'
      ? { value: value.value }
      : { value: [...value.value] }

/** Die Abweichungen als einfache Daten für den Vertrag. */
const plain = ({ entries, extra, env }: PathOverrides) => ({
  ...(entries && {
    entries: Object.fromEntries(Object.entries(entries).map(([id, value]) => [id, plainValue(value)]))
  }),
  ...(extra && { extra: [...extra] }),
  ...(env && { env: env.map((variable) => ({ ...variable })) })
})

export function routeCliCalls(
  router: AppRouter,
  overrides: CliCallOverrides,
  registry: Pick<WindowRegistry, 'pages'>
): Disposable {
  const broadcast = broadcaster(() => registry.pages())
  const unfollow = overrides.onChanged((paths) => broadcast(contract.changed, { paths: [...paths] }))
  const area = router.area(contract, {
    preview({ path }) {
      const preview = overrides.preview(path)
      return 'reason' in preview ? preview : { preview, overrides: plain(overrides.of(path)) }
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
