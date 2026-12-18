/**
 * Was der Erweiterungs-Host nach dem Verbinden tut (erweiterungen/12, Q12, Q20, Q23): holt die Haupt-Teile mit ihrem
 * geprüften Code vom Kern (`extension-host.parts`), baut je Instanz die API v1 über die Verbindung
 * (`createExtensionApi`, nichts sonst erreicht den Kern) und startet sie in der Folge des Kerns (`activate`, nach
 * `uses`, `hostOrder`). Vor jedem Code einer Erweiterung, auch vor ihren Ereignis-Handlern, sagt er dem Kern, wem ein
 * Absturz gälte (`enter`); ein Bündel, das nicht lädt oder dessen `activate` länger als `HOST_ACTIVATE_MS` braucht,
 * meldet er (`failed`), und wer es nutzt, startet nicht (Q22); die übrigen starten weiter. Aufrufe des eigenen Vertrags (`called`) beantwortet er mit `reply`, nach den Schemas der Erweiterung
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
import { HOST_ACTIVATE_MS } from '../shared/extension-api/host-process'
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

/** `activate` höchstens `HOST_ACTIVATE_MS` lang; danach `timeout`. */
async function within<T>(activating: Promise<T>): Promise<T | { readonly reason: 'timeout' }> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<{ readonly reason: 'timeout' }>((resolve) => {
    timer = setTimeout(() => resolve({ reason: 'timeout' }), HOST_ACTIVATE_MS)
  })
  try {
    return await Promise.race([activating, late])
  } finally {
    clearTimeout(timer)
  }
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

  /** Was nicht startete, je Ordner (`<scope>`, leer für die Nutzerdaten) und `id`: Wer es nutzt, startet nicht. */
  const failed = new Set<string>()
  const fail = (key: string, id: string) => {
    failed.add(`${key.slice(id.length + 1)}\0${id}`)
    area.failed({ key, reason: 'load-failed' })
  }
  const blocked = (key: string, id: string, uses: readonly string[]) =>
    uses.some((used) => failed.has(`\0${used}`) || failed.has(`${key.slice(id.length + 1)}\0${used}`))

  for (const part of await area.parts().catch(() => [])) {
    const read = readManifest(part.manifest)
    if ('reason' in read) {
      fail(part.key, part.key.split('.')[0] ?? part.key)
      continue
    }
    if (blocked(part.key, read.manifest.id, read.manifest.uses)) continue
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
    const one = { extension, dispose: () => (extension.dispose(), made.dispose()) }
    running.set(part.key, one)
    area.enter({ key: part.key })
    const started = await within(extension.activate())
    if ('ready' in started || started.reason === 'disposed') continue
    // Lädt nicht oder hängt: Sie endet, was sie anmeldete, endet mit ihr.
    running.delete(part.key)
    one.dispose()
    fail(part.key, read.manifest.id)
  }

  const reason = await session.closed
  for (const one of running.values()) one.dispose()
  running.clear()
  return reason
}
