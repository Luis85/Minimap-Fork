/**
 * Was der Erweiterungs-Host nach dem Verbinden tut (erweiterungen/12, Q12, Q20, Q23): holt die Haupt-Teile mit ihrem
 * geprüften Code vom Kern (`extension-host.parts`), baut je Instanz die API v1 über die Verbindung
 * (`createExtensionApi`, nichts sonst erreicht den Kern) und startet sie in der Folge des Kerns (`activate`, nach
 * `uses`, `hostOrder`). Vor jedem Code einer Erweiterung, auch vor ihren Ereignis-Handlern, sagt er dem Kern, wem ein
 * Absturz gälte (`enter`); ein Bündel, das nicht lädt oder dessen `activate` länger als `HOST_ACTIVATE_MS` braucht,
 * meldet er (`failed`), und wer es nutzt, startet nicht (Q22); die übrigen starten weiter. Aufrufe des eigenen
 * Vertrags (`called`) beantwortet er mit `reply`, nach den Schemas der Erweiterung (`lazyExtension.handle`); auf
 * `ping` antwortet er mit `alive`, solange keine Endlosschleife ihn hält.
 *
 * Nach einer Trennung wegen `slow-consumer` (ADR 0027) gibt der Kern einen Cursor (`extension-host.cursor`): Sind alle
 * gestartet, liest der Host damit nach (`./events.ts`), und ihre Handler bekommen, was dazwischen kam.
 *
 * Eingriffe (architecture/136): Ein Haupt-Teil meldet mit `api.workflows.intercept` je Ebene, die sein Manifest unter
 * `intercepts` erklärt, einen Handler an. Fragt der Kern (`intercept`), antwortet der Host mit `reply`: mit der Antwort
 * des Handlers (geprüft wird im Kern), `{ allow: true }`, wenn die Instanz für die Ebene keinen anmeldete, oder einem
 * Grund, wenn sie nicht läuft oder der Handler wirft. Vorher sagt er dem Kern, wem ein Absturz gälte (`enter`).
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
import { idOfInstance } from '../shared/extension-api/discover'
import { HOST_ACTIVATE_MS } from '../shared/extension-api/host-process'
import { lazyExtension } from '../shared/extension-api/lazy'
import { readManifest, type ExtensionManifest } from '../shared/extension-api/manifest'
import type { InterceptHandler, InterceptLevel } from '../shared/extension-api/intercept'
import { hostEvents, type HostEvents } from './events'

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

type CoreApi = ReturnType<typeof createApi>

interface Running {
  readonly key: string
  readonly extension: ReturnType<typeof lazyExtension>
  /** Die angemeldeten Eingreifer der Instanz, je Ebene (architecture/136). */
  readonly intercepts: Map<InterceptLevel, InterceptHandler<InterceptLevel>>
  dispose(): void
}

/** Meldet für eine Instanz Eingreifer an: nur Ebenen aus `intercepts` des Manifests, einer je Ebene. */
function interceptsOf(manifest: ExtensionManifest, intercepts: Running['intercepts']) {
  return <L extends InterceptLevel>(level: L, handler: InterceptHandler<L>) => {
    if (!manifest.intercepts[level]) return { reason: 'not-declared' } as const
    const own = handler as InterceptHandler<InterceptLevel>
    intercepts.set(level, own)
    return () => {
      if (intercepts.get(level) === own) intercepts.delete(level)
    }
  }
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

/** Was nicht startete, je Ordner (`<scope>`, leer für die Nutzerdaten) und `id`: Wer es nutzt, startet nicht (Q22). */
function failedSet() {
  const failed = new Set<string>()
  const scopeOf = (key: string, id: string) => key.slice(id.length + 1)
  return {
    add: (key: string, id: string) => void failed.add(`${scopeOf(key, id)}\0${id}`),
    blocks: (key: string, { id, uses }: ExtensionManifest) =>
      uses.some((used) => failed.has(`\0${used}`) || failed.has(`${scopeOf(key, id)}\0${used}`))
  }
}

/** Startet die Haupt-Teile in der Folge des Kerns; wer nicht lädt oder hängt, ist `load-failed`. */
async function startAll(
  core: CoreApi,
  events: HostEvents,
  load: (part: MainPart) => Promise<unknown>,
  running: Map<string, Running>
): Promise<void> {
  const area = core.extensionHost
  const client = { extensionApi: core.extensionApi, extensionEvents: core.extensionEvents, events }
  const failed = failedSet()
  const fail = (key: string, id: string) => {
    failed.add(key, id)
    area.failed({ key, reason: 'load-failed' })
  }
  for (const part of await area.parts().catch(() => [])) {
    const read = readManifest(part.manifest)
    if ('reason' in read) {
      fail(part.key, idOfInstance(part.key))
      continue
    }
    const { manifest } = read
    if (failed.blocks(part.key, manifest)) continue
    const enter = () => area.enter({ key: part.key })
    const intercepts: Running['intercepts'] = new Map()
    const intercept = interceptsOf(manifest, intercepts)
    const made = createExtensionApi(client, { ...manifest, enter, intercept }, repeat)
    const extension = lazyExtension(() => load(part), made.api)
    const one = {
      key: part.key,
      extension,
      intercepts,
      dispose: () => (extension.dispose(), made.dispose(), intercepts.clear())
    }
    running.set(part.key, one)
    enter()
    const started = await within(extension.activate())
    if ('ready' in started || started.reason === 'disposed') continue
    // Lädt nicht oder hängt: Was sie anmeldete, endet mit ihr.
    running.delete(part.key)
    one.dispose()
    fail(part.key, manifest.id)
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

  area.onIntercept((raw) => {
    const asked = v.safeParse(extensionHost.intercept.value, raw)
    if (!asked.success) return
    const { call, key, level, step } = asked.output
    const one = running.get(key)
    if (!one) return area.reply({ call, answer: { reason: 'not-running' } })
    void answerIntercept(one, level, step).then((answer) => area.reply({ call, answer }))
  })
  /** Erst nach `activate`: Vorher hat die Instanz ihre Eingreifer vielleicht noch nicht angemeldet (fail-closed). */
  async function answerIntercept(one: Running, level: InterceptLevel, step: unknown) {
    const started = await one.extension.activate()
    if ('reason' in started) return { reason: started.reason === 'disposed' ? 'not-running' : started.reason } as const
    const handler = one.intercepts.get(level)
    if (!handler) return { output: { allow: true } }
    area.enter({ key: one.key })
    try {
      return { output: await handler(step as never) }
    } catch {
      return { reason: 'failed' } as const
    }
  }

  const events = hostEvents(core.events, true)
  await startAll(core, events, load, running)
  const resume = await area.cursor().catch(() => undefined)
  if (resume?.cursor) await events.catchUp(resume.cursor)
  else events.release()

  const reason = await session.closed
  for (const one of running.values()) one.dispose()
  running.clear()
  return reason
}
