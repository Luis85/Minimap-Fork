/**
 * Der Schlüssel für die Kennungen des Handys (remote-control/121): `userData/remote-ids.json`. Geht er verloren, kennt das
 * Handy seinen offenen Chat nicht wieder und findet ihn in der Liste; Rechte hängen nicht daran.
 */
import { randomBytes } from 'node:crypto'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { PhoneKey } from '../../ports/phone-key'
import { contentOf } from '../../ports/stored-content'

export function jsonPhoneKey(data: Pick<AppData, 'read' | 'setKey'>): PhoneKey {
  let known: string | undefined
  function stored(): string | undefined {
    const key = contentOf(data.read(APP_FILES.remoteIds))?.['key']
    return typeof key === 'string' && /^[0-9a-f]{64}$/.test(key) ? key : undefined
  }
  function created(): string {
    const key = randomBytes(32).toString('hex')
    data.setKey(APP_FILES.remoteIds, 'key', key)
    return key
  }
  return { read: () => (known ??= stored() ?? created()) }
}
