import { vi } from 'vitest'
import type { RemoteShare } from '@src/main/ports/remote-control'
import type { RemoteDetails } from '@src/shared/remote/settings'

/** Eine laufende Freigabe ohne Server; ihre Aufrufe zählt der Test. */
export const fakeRemoteShare = () => ({
  url: 'https://example.test',
  code: 'test',
  details: (): RemoteDetails => ({ fingerprint: '', custom: false, firewall: 'unknown', checked: true }),
  invite: vi.fn<RemoteShare['invite']>(),
  dispose: vi.fn<RemoteShare['dispose']>()
})
