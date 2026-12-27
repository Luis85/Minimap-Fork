/** Ein Anbieter der Fähigkeit `pull-request-source` für Unit-Tests, ohne die Erweiterung dahinter. */
import { vi } from 'vitest'
import type { ImplOf } from '@src/shared/capabilities'
import type { PrSourceDetails } from '@src/shared/capabilities/pull-request-source'

type Source = ImplOf<'pull-request-source', 'main'>
export type SpiedSource = ReturnType<typeof spiedSource>

/** `source` mit gezählten Aufrufen. */
export const spiedSource = (source: Source) =>
  ({
    list: vi.fn<Source['list']>(source.list),
    inspect: vi.fn<Source['inspect']>(source.inspect),
    account: vi.fn<Source['account']>(source.account),
    pair: vi.fn<Source['pair']>(source.pair),
    interact: vi.fn<Source['interact']>(source.interact),
    publish: vi.fn<Source['publish']>(source.publish),
    merge: vi.fn<Source['merge']>(source.merge),
    cancel: vi.fn<Source['cancel']>(source.cancel)
  }) satisfies Source

/** Ein Anbieter, der genau einen Pull Request kennt und nichts schreibt. */
export function fakePullRequestSource(details: PrSourceDetails): SpiedSource {
  const { login } = details
  const unavailable = async () => ({ reason: 'unavailable' }) as const
  return spiedSource({
    list: async () => ({ value: { items: [], login } }),
    inspect: async () => ({ value: details }),
    account: async () => ({ value: { login: login ?? '', account: 'ich' } }),
    ...{ pair: unavailable, interact: unavailable, publish: unavailable, merge: unavailable },
    cancel: async () => ({ value: undefined })
  })
}
