/**
 * Das Typenpaket `@minimap/extension-api` und seine Vorlage (erweiterungen/09, Q15): Der Host erfüllt, was das Paket
 * Autoren verspricht; die Vorlage baut eine Beispiel-Erweiterung zu ESM-Bündeln, die der Host beim ersten Gebrauch
 * mit dem Kontextobjekt ausführt.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { afterAll, describe, expect, expectTypeOf, it, vi } from 'vitest'
import type * as Package from '@minimap/extension-api'
import type { CoreEventName, CoreEventOf } from '@src/shared/contract/events'
import type { ExtensionApi } from '@src/shared/extension-api/api'
import { lazyExtension } from '@src/shared/extension-api/lazy'
import { readManifest } from '@src/shared/extension-api/manifest'

const template = join('packages', 'extension-api', 'template')
const out = mkdtempSync(join(tmpdir(), 'minimap-extension-'))
afterAll(() => rmSync(out, { recursive: true, force: true }))

/** Das Bündel mit der Laufzeit des Pakets statt des Imports, wie der Host sie bereitstellt (Q14). */
function hosted(bundle: string): string {
  const runtime = readFileSync(join('packages', 'extension-api', 'index.js'), 'utf8')
  const url = `data:text/javascript;base64,${Buffer.from(runtime).toString('base64')}`
  const file = join(out, `hosted-${bundle}`)
  writeFileSync(file, readFileSync(join(out, bundle), 'utf8').replaceAll('"@minimap/extension-api"', `"${url}"`))
  return pathToFileURL(file).href
}

describe('Typenpaket @minimap/extension-api (erweiterungen/09)', () => {
  it('der Host erfüllt die API des Pakets: jeden Bereich und jedes Ereignis des Katalogs', () => {
    // Zuweisbarkeit wie beim Übersetzen einer Erweiterung: Scheitert sie, scheitert die Typprüfung dieser Datei.
    // `events.on` ist generisch über den Namen; TypeScript vergleicht es nicht über zwei Kataloge, darum je Name.
    const fulfils = (api: Omit<ExtensionApi, 'events'>): Omit<Package.ExtensionApi, 'events'> => api
    type PerEvent = { [N in CoreEventName]: CoreEventOf<N> extends Package.CoreEvent<N> ? true : N }
    expectTypeOf<PerEvent[CoreEventName]>().toEqualTypeOf<true>()
    expectTypeOf<Package.CoreEventName>().toEqualTypeOf<CoreEventName>()
    expect(fulfils).toBeTypeOf('function')
  })

  it('das Paket nennt dieselben Bereiche wie der Host, ohne Terminal, Benachrichtigung und Ton', () => {
    expectTypeOf<keyof Package.ExtensionApi>().toEqualTypeOf<keyof ExtensionApi>()
    expectTypeOf<keyof Package.FilesApi>().toEqualTypeOf<'read' | 'update' | 'follow' | 'poll'>()
  })

  it('das Manifest der Vorlage ist gültig', () => {
    const read = readManifest(JSON.parse(readFileSync(join(template, 'extension.json'), 'utf8')))
    expect(read).not.toHaveProperty('reason')
  })

  it('die Vorlage baut die Beispiel-Erweiterung zu ESM-Bündeln; vue, pinia und die API bleiben Importe', async () => {
    await build({
      root: template,
      configFile: join(template, 'vite.config.ts'),
      logLevel: 'silent',
      build: { outDir: out, emptyOutDir: true }
    })
    for (const bundle of ['renderer.js', 'main.js']) {
      const code = readFileSync(join(out, bundle), 'utf8')
      expect(code, bundle).toMatch(/^import .* from "@minimap\/extension-api";$/m)
      expect(code, bundle).toMatch(/^export \{/m)
      expect(code, bundle).not.toMatch(/\brequire\(/)
    }
  }, 60_000)

  it('der Host führt das gebaute Bündel beim ersten Befehl aus, mit dem Kontextobjekt (Q17)', async () => {
    const info = vi.fn()
    const api = {
      environment: { active: async () => ({ environment: '/repo' }) },
      tickets: {
        list: async () => ({
          tickets: [{ status: 'needs-triage' }, { status: 'resolved' }, { status: 'ready-for-agent' }]
        })
      },
      settings: { get: async () => ({ nurOffen: true }) },
      logger: { info, warn: vi.fn(), error: vi.fn() }
    } as unknown as ExtensionApi
    const load = vi.fn(() => import(/* @vite-ignore */ hosted('renderer.js')))
    const extension = lazyExtension(load, api)
    expect(load).not.toHaveBeenCalled()
    expect(await extension.run('zaehlen')).toEqual({ ran: true })
    expect(info).toHaveBeenCalledWith('Tickets: 2')
  })

  it('der Haupt-Teil abonniert beim Start ein Ereignis und gibt das Abo beim Abschalten frei', async () => {
    const unsubscribe = vi.fn()
    const on = vi.fn(() => unsubscribe)
    const api = {
      data: { loadData: async () => ({ data: { moves: 2 } }), saveData: vi.fn(async () => ({ saved: true })) },
      events: { on },
      logger: { error: vi.fn() }
    } as unknown as ExtensionApi
    const extension = lazyExtension(() => import(/* @vite-ignore */ hosted('main.js')), api)
    expect(await extension.run('fehlt')).toEqual({ reason: 'unknown-command' })
    expect(on).toHaveBeenCalledWith('ticket.moved', expect.any(Function))
    extension.dispose()
    expect(unsubscribe).toHaveBeenCalledTimes(1)
  })
})
