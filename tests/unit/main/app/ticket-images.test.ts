/**
 * Der Dienst „Bilder der Tickets“ im ganzen Zusammenbau (workflow-board/74): Er entsteht über den echten Auflöser, läuft
 * ohne Fenster und endet mit der Umgebung. Eine Operation gibt es noch nicht, darum fragt der Test den Auflöser selbst.
 */
import { cpSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, expect, it, onTestFinished, vi } from 'vitest'
import { environmentFiles } from '@src/main/adapters/node-files/text-files'
import { compose } from '@src/main/app/compose'
import { serveCore } from '@src/main/app/serve-core'
import type * as EnvironmentModule from '@src/main/environment'
import type { EnvironmentFiles } from '@src/main/ports/environment-files'
import type { EnvironmentServices } from '@src/main/ports/environment-services'
import type { AppWindows } from '@src/main/windows'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { fakePage } from '@tests/fakes/connection'
import { fakeShell, host, parts, settle, useComposeFolder } from './compose-fakes'

/** Der Auflöser, den der Zusammenbau zuletzt gebaut hat. */
const built = vi.hoisted(() => ({ services: undefined as unknown }))
vi.mock('@src/main/environment', async (original) => {
  const real = await original<typeof EnvironmentModule>()
  const createEnvironmentServices = (given: never) => (built.services = real.createEnvironmentServices(given))
  return { ...real, createEnvironmentServices }
})

useComposeFolder()

const FIXTURE = join(process.cwd(), 'fixtures/workflow-board/ticketbilder/hauptordner')
const IMAGE = readFileSync(join(FIXTURE, 'ausleihe/issues/assets/01-anzeige-1.png'))
let environment: AbsolutePath
beforeEach(() => {
  environment = absolutePath(realpathSync.native(mkdtempSync(join(tmpdir(), 'minimap-ticketbilder-'))))
  cpSync(FIXTURE, join(environment, '.scratch'), { recursive: true })
  return () => rmSync(environment, { recursive: true, force: true })
})

/** Dateien, deren Lesen von Bytes auf `open` wartet; `reached` meldet, dass ein Aufruf dort steht. */
function heldFiles() {
  let open = (): void => undefined
  let arrived = (): void => undefined
  const opened = new Promise<void>((resolve) => (open = resolve))
  const reached = new Promise<void>((resolve) => (arrived = resolve))
  const waiting = (files: EnvironmentFiles): EnvironmentFiles => ({
    ...files,
    async readBytes(...given) {
      arrived()
      await opened
      return files.readBytes(...given)
    },
    guarded: (closed) => waiting(files.guarded!(closed))
  })
  return { files: waiting(environmentFiles), open: () => open(), reached }
}

async function started(kind: 'serve' | 'app', files: EnvironmentFiles = environmentFiles) {
  const base = parts()
  let shown: { page: ReturnType<typeof fakePage>; environment: { path: AbsolutePath; name: string } }[] = []
  const given = {
    ...base,
    files,
    windows(windowParts: Parameters<typeof base.windows>[0]): AppWindows {
      const windows = base.windows(windowParts)
      return { ...windows, registry: { ...windows.registry, environmentPages: () => shown } }
    }
  }
  const channel = { onLine: () => {}, onEnd: () => {}, onSignal: () => {}, say: () => {} }
  const { shell } = fakeShell()
  const app = kind === 'serve' ? serveCore(given, shell, channel) : compose(given, shell)
  onTestFinished(() => app.dispose())
  await settle()
  const services = built.services as EnvironmentServices
  return {
    app,
    read: (caller: 'owner' | 'external' | 'minimap-agent' = 'external') =>
      services.use('images', { caller: { kind: caller }, environment }, (images) =>
        images.read('.scratch/ausleihe/issues/01-anzeige.md', 'assets/01-anzeige-1.png')
      ),
    window() {
      shown = [{ page: fakePage(1), environment: { path: environment, name: 'a' } }]
      const opened = host.windowParts.at(-1)?.onEnvironmentOpen?.(environment)
      return () => {
        shown = []
        opened?.dispose()
      }
    }
  }
}

const bytesOf = (answer: object) => ('data' in answer ? Buffer.from(answer.data as Uint8Array) : answer)

it('ohne ein Fenster liefert er jedem Aufrufer die Bytes', async () => {
  const { app, read } = await started('serve')
  for (const caller of ['external', 'minimap-agent', 'owner'] as const) {
    const answer = await read(caller)
    expect(answer).toMatchObject({ kind: 'image', folder: environment, mimeType: 'image/png' })
    expect(bytesOf(answer)).toEqual(IMAGE)
  }
  app.dispose()
  expect(await read()).toEqual({ reason: 'environment-not-open' })
})

it('schließt die Umgebung, während er liest, endet der Aufruf mit seinem Bild', async () => {
  const held = heldFiles()
  const { read, window } = await started('app', held.files)
  const close = window()
  const pending = read()
  await held.reached
  close()
  held.open()
  expect(bytesOf(await pending)).toEqual(IMAGE)
  window()
  expect(bytesOf(await read())).toEqual(IMAGE)
})
