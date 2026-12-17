import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { readManifest, settingSchemaOf } from '@src/shared/extension-api/manifest'

const folder = join('fixtures', 'erweiterungen', 'manifeste')
const json = (kind: string, file: string): unknown => JSON.parse(readFileSync(join(folder, kind, file), 'utf8'))

/** Je ungültigem Manifest die Stelle, an der es scheitert (Anfang des Pfads). */
const failing: Record<string, string> = {
  'id-gross.json': 'id',
  'ohne-version.json': 'version',
  'version-kein-semver.json': 'version',
  'einstieg-nach-draussen.json': 'main',
  'einstieg-absolut.json': 'renderer',
  'einstieg-typescript.json': 'renderer',
  'ohne-englisch.json': 'messages.en',
  'titel-fehlt-im-katalog.json': 'contributes.commands.zaehlen.title',
  'befehl-name.json': 'contributes.commands',
  'vorgabe-ausserhalb.json': 'settings.grenze.default',
  'auswahl-ohne-vorgabe.json': 'settings.ansicht.default',
  'einstellung-art.json': 'settings.farbe',
  'nutzt-sich-selbst.json': 'uses',
  'kein-objekt.json': ''
}

describe('Manifest extension.json (erweiterungen/09, Q15)', () => {
  it.each(readdirSync(join(folder, 'gueltig')))('liest das gültige Manifest %s', (file) => {
    const read = readManifest(json('gueltig', file))
    expect(read).not.toHaveProperty('reason')
  })

  it('jedes ungültige Fixture hat eine erwartete Stelle, und jede erwartete Stelle ein Fixture', () => {
    expect(readdirSync(join(folder, 'ungueltig')).toSorted()).toEqual(Object.keys(failing).toSorted())
  })

  it.each(Object.entries(failing))('weist %s ab, mit Grund und Stelle %s', (file, path) => {
    const read = readManifest(json('ungueltig', file))
    if (!('reason' in read)) throw new Error(`${file} wurde angenommen`)
    expect(read.reason).toBe('invalid-manifest')
    expect(
      read.issues.some((issue) => issue.startsWith(path)),
      read.issues.join(', ')
    ).toBe(true)
  })

  it('liest die Daten des vollständigen Manifests mit Vorgaben', () => {
    const read = readManifest(json('gueltig', 'vollstaendig.json'))
    if ('reason' in read) throw new Error(read.issues.join(', '))
    const { manifest } = read
    expect(manifest.id).toBe('ticket-zaehler')
    expect(manifest.contributes.commands['zaehlen']).toEqual({ title: 'count' })
    expect(manifest.uses).toEqual(['andere'])
    expect(manifest.settings['nurOffen']?.scope).toBe('folder')
    expect(manifest.settings['grenze']?.scope).toBe('app')
    expect(manifest.messages.de?.['count']).toBe('Tickets zählen')
  })

  it('ohne Beiträge, Einstellungen und Abhängigkeiten gelten leere', () => {
    const read = readManifest(json('gueltig', 'nur-daten.json'))
    if ('reason' in read) throw new Error(read.issues.join(', '))
    expect(read.manifest).toMatchObject({
      contributes: { commands: {}, pages: {}, paneKinds: {} },
      settings: {},
      provides: [],
      uses: []
    })
    expect(read.manifest).not.toHaveProperty('main')
  })

  it('macht aus jeder Einstellung ein Schema mit Vorgabe: Ein falscher Wert fällt auf sie zurück', () => {
    const read = readManifest(json('gueltig', 'vollstaendig.json'))
    if ('reason' in read) throw new Error(read.issues.join(', '))
    const { grenze, nurOffen, ansicht, praefix } = read.manifest.settings
    if (!grenze || !nurOffen || !ansicht || !praefix) throw new Error('Einstellung fehlt')
    expect(v.parse(settingSchemaOf(grenze), 7)).toBe(7)
    expect(v.parse(settingSchemaOf(grenze), 99)).toBe(5)
    expect(v.parse(settingSchemaOf(grenze), 'sieben')).toBe(5)
    expect(v.parse(settingSchemaOf(grenze), undefined)).toBe(5)
    expect(v.parse(settingSchemaOf(nurOffen), false)).toBe(false)
    expect(v.parse(settingSchemaOf(ansicht), 'raster')).toBe('raster')
    expect(v.parse(settingSchemaOf(ansicht), 'karte')).toBe('liste')
    expect(v.parse(settingSchemaOf(praefix), 'x'.repeat(21))).toBe('')
  })
})
