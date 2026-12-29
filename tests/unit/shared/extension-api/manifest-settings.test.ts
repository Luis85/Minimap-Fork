/** Einstellungen im Manifest als Definitionen der Schicht (erweiterungen/52): ältere und neue Form, und was abgelehnt wird. */
import { describe, expect, it } from 'vitest'
import { readManifest } from '@src/shared/extension-api/manifest'
import { shownSetting } from '@src/shared/extension-api/manifest-settings'
import { storageOf, type SettingDefinition } from '@src/shared/setting-definitions/definition'
import { strayFields } from '@tests/support/setting-fields'
import older from '@fixtures/erweiterungen/manifeste/gueltig/vollstaendig.json'
import newer from '@fixtures/erweiterungen/manifeste/gueltig/mit-definitionen.json'

const base = { name: 'X', version: '1.0.0', minAppVersion: '0.1.0', messages: { en: { title: 'Title' } } }
/** Liest ein Manifest mit genau einer Einstellung `eine` und gibt die Stellen, die nicht passen. */
function issuesOf(eine: object, more: object = {}): readonly string[] {
  const read = readManifest({
    ...base,
    id: 'probe',
    settings: { eine: { title: 'title', scope: 'app', ...eine }, ...more }
  })
  return 'reason' in read ? read.issues : []
}
function settingsOf(json: unknown): Readonly<Record<string, SettingDefinition>> {
  const read = readManifest(json)
  if ('reason' in read) throw new Error(read.issues.join(', '))
  return read.manifest.settings
}
const toggle = { kind: 'toggle', default: false }

describe('Die Einstellungen eines Manifests', () => {
  it('macht aus der älteren Form dieselben Definitionen mit denselben Grenzen', () => {
    const { grenze, nurOffen, ansicht, praefix } = settingsOf(older)
    expect(grenze).toMatchObject({ kind: 'number', scope: 'app', default: 5 })
    expect(nurOffen).toMatchObject({ kind: 'toggle', scope: 'folder', default: true })
    expect(ansicht).toMatchObject({ kind: 'choice', options: [{ value: 'liste' }, { value: 'raster' }] })
    expect(praefix).toMatchObject({ kind: 'multiline', maxLength: 20 })
    // Ein Zeilenumbruch war in der älteren Form gültig und bleibt es.
    expect(shownSetting(praefix!, 'a\nb')).toBe('a\nb')
  })

  it('nimmt Definitionen der Schicht an, wie sie sind; keine hat ein Merkmal, das ihre Art nicht kennt', () => {
    const settings = settingsOf(newer)
    const { alt: _alt, ...asWritten } = newer.settings
    expect(settings).toMatchObject(asWritten)
    expect(Object.values(settings).flatMap(strayFields)).toEqual([])
    expect(Object.fromEntries(Object.entries(settings).map(([name, one]) => [name, storageOf(one)]))).toMatchObject({
      ort: 'project',
      takt: 'local',
      senden: 'app',
      teilen: 'local',
      schluessel: 'app',
      ordnerschluessel: 'local'
    })
  })

  it('liest dasselbe, wenn das Fenster das gelesene Manifest noch einmal liest', () => {
    for (const json of [older, newer]) {
      const read = readManifest(json)
      if ('reason' in read) throw new Error(read.issues.join(', '))
      expect(readManifest(structuredClone(read.manifest))).toEqual(read)
    }
  })

  it.each<[string, object, string]>([
    ['ein fremdes Merkmal der Art', { ...toggle, max: 3 }, 'max'],
    ['Rechte ohne strengsten Wert', { ...toggle, rights: true }, 'strictest'],
    ['einen strengsten Wert ohne Rechte', { ...toggle, strictest: false }, 'strictest'],
    ['einen strengsten Wert anderer Art', { ...toggle, rights: true, strictest: 'aus' }, 'strictest'],
    ['Rechte im Projektordner', { ...toggle, scope: 'folder', rights: true, strictest: false }, 'local'],
    ['lokal für alle Ordner', { ...toggle, local: true }, 'local'],
    ['keine Geltung', { ...toggle, scope: undefined }, 'scope'],
    ['eine Vorgabe außerhalb der Grenzen', { kind: 'number', max: 3, default: 4 }, 'default'],
    [
      'Rechte an einem Feld',
      { kind: 'group', default: { an: false }, fields: { an: { kind: 'toggle', title: 'title', rights: true } } },
      'fields.an.rights'
    ],
    ['ein Geheimnis in einer Liste', { kind: 'list', default: [], item: { kind: 'secret' } }, 'item'],
    [
      'ein Muster an den Namen einer Liste',
      { kind: 'list', default: {}, keys: { pattern: '(a+)+' }, item: { kind: 'toggle' } },
      'keys.pattern'
    ],
    [
      'ein Feld, das Valibot still fallen ließe',
      { kind: 'group', default: {}, fields: JSON.parse('{"constructor":{"kind":"toggle","title":"title"}}') },
      'fields.constructor'
    ],
    ['einen Suchtext, den der Katalog nicht hat', { ...toggle, keywords: 'fehlt' }, 'keywords'],
    [
      'eine Bedingung auf eine Einstellung des Kerns',
      { ...toggle, locked: { when: { key: 'core.pluginSwitches', equals: true } } },
      'locked.when.key'
    ],
    [
      'eine Bedingung auf eine unbekannte eigene',
      { ...toggle, visible: { when: { key: 'probe.fehlt', equals: true } } },
      'visible.when.key'
    ]
  ])('lehnt ab: %s', (_name, eine, at) => {
    expect(issuesOf(eine)).toContainEqual(
      expect.stringMatching(new RegExp(`^settings\\.eine\\.${at.replaceAll('.', '\\.')}`))
    )
  })

  it.each([
    ['local', { scope: 'folder', local: true }],
    ['rights', { rights: true }],
    ['strictest', { strictest: false }],
    ['kind', { kind: 'secret' }]
  ])('lehnt `%s` in der älteren Form ab, statt es still zu übergehen', (at, more) => {
    const older = [
      { type: 'boolean', default: true },
      { type: 'number', default: 1 },
      { type: 'string', default: '' },
      { type: 'choice', default: 'a', options: ['a'] }
    ]
    for (const one of older) expect(issuesOf({ ...one, ...more })).toEqual([`settings.eine.${at}`])
  })

  it('duldet andere unbekannte Felder in der älteren Form wie bisher', () => {
    expect(issuesOf({ type: 'boolean', default: true, hinweis: 'x' })).toEqual([])
  })

  it('lehnt eine Bedingung auf ein Geheimnis ab', () => {
    const token = { kind: 'secret', scope: 'app', title: 'title' }
    const asking = { ...toggle, visible: { when: { key: 'probe.token', equals: 'abc' } } }
    expect(issuesOf(asking, { token })).toEqual(['settings.eine.visible.when.key'])
  })

  it('lehnt eine sehr tief verschachtelte Definition ab, statt an ihr zu scheitern', () => {
    let item: object = { kind: 'toggle' }
    for (let depth = 0; depth < 5000; depth++) item = { kind: 'list', item }
    expect(issuesOf({ kind: 'list', default: [], item })).not.toEqual([])
  })
})
