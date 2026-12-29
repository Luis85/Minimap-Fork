/** `npm run serve -- --probe` behält Adresse und Zertifikat für sich (remote-control/147, 369). */
import { expect, it, vi } from 'vitest'

const app = vi.hoisted(() => ({ isPackaged: false, getPath: () => '/profil' }))
vi.mock('electron', () => ({ app, nativeImage: {} }))
vi.mock('../../../../build/icon.png?asset', () => ({ default: '' }))
import { probePlace } from '@src/main/app/remote-host'

it('gibt nur der Probe aus dem Quellstand einen eigenen Port und Ordner', () => {
  expect(probePlace(['minimap', 'serve'])).toBeUndefined()
  expect(probePlace(['minimap', '--serve-probe'])).toEqual({
    folder: expect.stringMatching(/profil.remote-control$/),
    port: 47832
  })
  app.isPackaged = true
  expect(probePlace(['minimap', '--serve-probe'])).toBeUndefined()
})
