/**
 * Was der Erweiterungs-Host nach dem Verbinden tut (erweiterungen/12, Q12, Q20, Q23): holt die Haupt-Teile mit ihrem
 * geprüften Code vom Kern (`extension-host.parts`), baut je Instanz die API v1 über die Verbindung
 * (`createExtensionApi`, nichts sonst erreicht den Kern) und startet sie der Reihe nach (`activate`). Vor jedem Code
 * einer Erweiterung sagt er dem Kern, wem ein Absturz gälte (`enter`); ein Bündel, das nicht lädt, meldet er
 * (`failed`). Aufrufe des eigenen Vertrags (`called`) beantwortet er mit `reply`, nach den Schemas der Erweiterung
 * (`lazyExtension.handle`); auf `ping` antwortet er mit `alive`, solange keine Endlosschleife ihn hält.
 *
 * Ohne Node und Electron: Den Code lädt `load` (im Prozess ein `import()`, `./index.ts`), den Transport gibt
 * `connectToCore`. Endet die Verbindung, gibt er alle Erweiterungen frei und nennt den Grund.
 */
import * as v from 'valibot'
import { createApi } from '../shared/contract/client'
import type { Transport } from '../shared/contract/client'
import { extensionHost } from '../shared/contract/extension-host'
import type { CloseReason } from '../shared/contract/frames'
import { createExtensionApi, type Repeat } from '../shared/extension-api/client'
import { lazyExtension } from '../shared/extension-api/lazy'
import { readManifest } from '../shared/extension-api/manifest'

/** Eine begrüßte Verbindung, wie `connectToCore` sie gibt. */
interface HostSession {
  readonly transport: Transport
  readonly closed: Promise<CloseReason>
}

/** Ein Haupt-Teil, wie der Kern ihn schickt. */
interface MainPart {
  readonly key: string
  readonly code: string
}

interface Running {
  readonly extension: ReturnType<typeof lazyExtension>
  dispose(): void
}

/** Der Takt für `files.poll`: Der Prozess hat kein Fenster, das ihn beendet; das tut `dispose` der API. */
const repeat: Repeat = (tick, ms) => {
  const timer = setInterval(tick, ms)
  return () => clearInterval(timer)
}

/** Startet die Haupt-Teile und dient ihnen, bis die Verbindung endet; dann der Grund. */
export async function runHost(session: HostSession, load: (part: MainPart) => Promise<unknown>): Promise<CloseReason> {
  const core = createApi(session.transport)
  const area = core.extensionHost
  const running = new Map<string, Running>()

  area.onPing(() => area.alive())
  area.onCalled((raw) => {
    const call = v.safeParse(extensionHost.called.value, raw)
    if (!call.success) return
    const { call: id, key, name, input } = call.output
    const one = running.get(key)
    if (!one) return area.reply({ call: id, answer: { reason: 'not-running' } })
    area.enter({ key })
    void one.extension.handle(name, input).then((answer) => {
      if (!('reason' in answer)) return area.reply({ call: id, answer })
      area.reply({ call: id, answer: { reason: answer.reason === 'disposed' ? 'not-running' : answer.reason } })
    })
  })

  for (const part of await area.parts().catch(() => [])) {
    const read = readManifest(part.manifest)
    if ('reason' in read) {
      area.failed({ key: part.key, reason: 'load-failed' })
      continue
    }
    const made = createExtensionApi(
      core,
      {
        id: read.manifest.id,
        settings: read.manifest.settings,
        uses: read.manifest.uses,
        enter: () => area.enter({ key: part.key })
      },
      repeat
    )
    const extension = lazyExtension(() => load(part), made.api)
    running.set(part.key, { extension, dispose: () => (extension.dispose(), made.dispose()) })
    area.enter({ key: part.key })
    const started = await extension.activate()
    if ('reason' in started && started.reason === 'load-failed') area.failed({ key: part.key, reason: 'load-failed' })
  }

  const reason = await session.closed
  for (const one of running.values()) one.dispose()
  running.clear()
  return reason
}
