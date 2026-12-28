/**
 * Konformitätssuite für den Port `CertificateFile` (agenten-zugriff/63): was jede Datei mit dem bekannten Fingerabdruck
 * zusagt, der Adapter mit Dateien (`src/main/adapters/app-data/certificate-file.ts`) wie der Ersatz aus
 * `tests/fakes/certificate-file.ts`. Eine Umsetzung bringt eine Fabrik mit, die eine Datei ohne Fingerabdruck öffnet.
 */
import { describe, expect, it } from 'vitest'
import type { CertificateFile } from '../../src/main/ports/certificate-file'

/** Ein gültiger Fingerabdruck aus lauter gleichen Paaren. */
export const fingerprintOf = (pair: string): string => Array<string>(32).fill(pair).join(':')

export function certificateFileConformance(name: string, open: () => Promise<CertificateFile> | CertificateFile) {
  describe(`CertificateFile: ${name}`, () => {
    it('kennt ohne Datei keinen Fingerabdruck und liest danach den zuletzt geschriebenen', async () => {
      const file = await open()
      expect(await file.read()).toEqual({ fingerprint: undefined })
      for (const fingerprint of [fingerprintOf('AB'), fingerprintOf('0C')]) {
        expect(await file.write(fingerprint)).toEqual({ ok: true })
        expect(await file.read()).toEqual({ fingerprint })
      }
    })

    it('hält ein angekündigtes neben dem bekannten oder allein, bis der Fingerabdruck wieder allein geschrieben wird', async () => {
      const file = await open()
      const pending = fingerprintOf('0C')
      for (const fingerprint of [undefined, fingerprintOf('AB')]) {
        expect(await file.write(fingerprint, pending)).toEqual({ ok: true })
        expect(await file.read()).toEqual({ fingerprint, pending })
      }
      expect(await file.write(pending)).toEqual({ ok: true })
      expect(await file.read()).toEqual({ fingerprint: pending })
    })
  })
}
