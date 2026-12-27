/**
 * Orte und Vorrang der Nutzer-Erweiterungen (erweiterungen/10, Q16): Kern-IDs sind reserviert, die Kopie der
 * Nutzerdaten schlägt die des Ordners; ein ungültiges Manifest oder eine zu neue `minAppVersion` steht als
 * fehlgeschlagen mit Grund, der Rest läuft. Aus einem Ordner startet bis zur Vertrauensfrage (11) nichts.
 */
import { describe, expect, it } from 'vitest'
import { lackedBy, newerThan, resolveExtensions, type FoundExtension } from '@src/shared/extension-api/discover'

const manifest = (id: string, more: Record<string, unknown> = {}) => ({
  id,
  name: id,
  version: '1.0.0',
  minAppVersion: '0.1.0',
  messages: { en: {} },
  ...more
})

const found = (place: FoundExtension['place'], folder: string, json: unknown): FoundExtension => ({
  place,
  folder,
  json
})

const resolve = (list: FoundExtension[]) =>
  resolveExtensions(list, { reserved: ['inbox', 'canvas'], appVersion: '0.4.0' }).map(({ id, place, state }) => ({
    id,
    place,
    state
  }))

describe('resolveExtensions (erweiterungen/10, Q16)', () => {
  it('eine gültige ist von beiden Orten noch nicht vertraut; das entscheidet der Lader (erweiterungen/97)', () => {
    expect(
      resolve([found('user', 'zaehler', manifest('zaehler')), found('folder', 'teamwerk', manifest('teamwerk'))])
    ).toEqual([
      { id: 'zaehler', place: 'user', state: { kind: 'untrusted' } },
      { id: 'teamwerk', place: 'folder', state: { kind: 'untrusted' } }
    ])
  })

  it('dieselbe id in Nutzerdaten und Ordner: die Kopie des Nutzers gewinnt, auch wenn sie scheitert', () => {
    expect(resolve([found('folder', 'doppelt', manifest('doppelt')), found('user', 'doppelt', undefined)])).toEqual([
      { id: 'doppelt', place: 'user', state: { kind: 'failed', reason: 'invalid-manifest' } }
    ])
  })

  it('Kern-IDs sind reserviert, an beiden Orten', () => {
    expect(resolve([found('user', 'inbox', manifest('inbox')), found('folder', 'canvas', manifest('canvas'))])).toEqual(
      [
        { id: 'inbox', place: 'user', state: { kind: 'failed', reason: 'reserved-id' } },
        { id: 'canvas', place: 'folder', state: { kind: 'failed', reason: 'reserved-id' } }
      ]
    )
  })

  it('ungültiges Manifest, kein JSON oder eine id, die nicht der Name des Ordners ist: fehlgeschlagen', () => {
    expect(
      resolve([
        found('user', 'ohne-version', { ...manifest('ohne-version'), version: undefined }),
        found('user', 'kaputt', undefined),
        found('user', 'falscher-name', manifest('anderer-name'))
      ]).map(({ state }) => state)
    ).toEqual([
      { kind: 'failed', reason: 'invalid-manifest' },
      { kind: 'failed', reason: 'invalid-manifest' },
      { kind: 'failed', reason: 'invalid-manifest' }
    ])
  })

  it('eine minAppVersion neuer als die App: zu neu für diese Version; gleich oder älter nicht', () => {
    expect(
      resolve([
        found('user', 'zu-neu', manifest('zu-neu', { minAppVersion: '0.5.0' })),
        found('user', 'gleich', manifest('gleich', { minAppVersion: '0.4.0' })),
        found('user', 'vorab', manifest('vorab', { minAppVersion: '0.4.0-beta.1' }))
      ]).map(({ state }) => state)
    ).toEqual([{ kind: 'failed', reason: 'incompatible-version' }, { kind: 'untrusted' }, { kind: 'untrusted' }])
  })

  it('das Manifest einer bereiten Erweiterung kommt mit, mit Vorgaben', () => {
    const [ready] = resolveExtensions([found('user', 'zaehler', manifest('zaehler'))], {
      reserved: [],
      appVersion: '0.4.0'
    })
    expect(ready?.manifest).toMatchObject({ id: 'zaehler', contributes: { commands: {}, pages: {} }, settings: {} })
  })
})

describe('lackedBy (Q22, oberflaechen-architektur/26)', () => {
  const lacks = (list: FoundExtension[]) => {
    const all = resolveExtensions(list, { reserved: ['board', 'costs', 'canvas'], appVersion: '0.4.0' })
    return Object.fromEntries(all.map((one) => [one.id, lackedBy(one, all)]))
  }

  it('nennt nur, was mit reserved-id ausfiel; aus den Nutzerdaten für alle, aus dem Ordner nur für den Ordner', () => {
    const uses = ['board', 'costs', 'fehlt', 'zu-neu']
    expect(
      lacks([
        found('user', 'board', manifest('board')),
        found('folder', 'costs', manifest('costs')),
        found('user', 'zu-neu', manifest('zu-neu', { minAppVersion: '0.5.0' })),
        found('user', 'nutzer', manifest('nutzer', { uses })),
        found('folder', 'team', manifest('team', { uses }))
      ])
    ).toEqual({ board: [], costs: [], 'zu-neu': [], nutzer: ['board'], team: ['board', 'costs'] })
  })

  it('auch mit kaputtem Manifest, fehlender Datei oder falscher `id` ausgefallene zählen (RAHMEN26-4)', () => {
    const uses = ['board', 'costs', 'settings', 'accounts']
    expect(
      lacks([
        found('user', 'board', { id: 'board' }),
        found('user', 'costs', undefined),
        found('user', 'settings', manifest('andere')),
        found('user', 'nutzer', manifest('nutzer', { uses }))
      ])
    ).toEqual({ board: [], costs: [], settings: [], nutzer: ['board', 'costs', 'settings'] })
  })

  it('eine früher vergebene Kennung meint weiter den Kern, auch neben einem ausgefallenen Ordner (RAHMEN26-W1)', () => {
    expect(
      lacks([
        found('user', 'canvas', manifest('canvas')),
        found('user', 'nutzer', manifest('nutzer', { uses: ['canvas'] })),
        found('folder', 'team', manifest('team', { uses: ['canvas'] }))
      ])
    ).toEqual({ canvas: [], nutzer: [], team: [] })
  })
})

describe('newerThan', () => {
  it.each([
    ['0.2.0', '0.1.9', true],
    ['1.0.0', '0.99.99', true],
    ['0.10.0', '0.9.0', true],
    ['0.1.0', '0.1.0', false],
    ['0.1.0-beta.1', '0.1.0', false],
    ['0.1.0', '0.1.0-beta.1', true],
    ['0.1.0-beta.2', '0.1.0-beta.1', true],
    ['0.1.0-beta.10', '0.1.0-beta.9', true],
    ['0.1.0-alpha', '0.1.0-beta', false]
  ])('%s neuer als %s: %s', (version, than, expected) => {
    expect(newerThan(version, than)).toBe(expected)
  })
})

describe('Reservierte Endungen der Inhaltsarten (erweiterungen/24)', () => {
  const withEnding = (id: string, ending: string) =>
    manifest(id, { contributes: { paneKinds: { ansicht: { files: [ending] } } } })
  const resolveWith = (list: FoundExtension[]) =>
    resolveExtensions(list, {
      reserved: ['canvas'],
      reservedFiles: ['.canvas', '.md', '.markdown', '.html', '.htm'],
      appVersion: '0.4.0'
    })

  it('eine Endung des Kerns macht das Manifest ungültig, mit Manifest; eine freie nicht', () => {
    const [taken, free] = resolveWith([
      found('user', 'belegt', withEnding('belegt', '.canvas')),
      found('user', 'frei', withEnding('frei', '.count'))
    ])
    expect(taken?.state).toEqual({ kind: 'failed', reason: 'invalid-manifest' })
    expect(taken?.manifest?.id).toBe('belegt')
    expect(free?.state).toEqual({ kind: 'untrusted' })
  })

  it.each(['.md', '.markdown', '.html', '.htm'])('die eingebaute Darstellung von %s ist reserviert', (ending) => {
    const [one] = resolveWith([found('folder', 'eigen', withEnding('eigen', ending))])
    expect(one?.state).toEqual({ kind: 'failed', reason: 'invalid-manifest' })
  })
})
