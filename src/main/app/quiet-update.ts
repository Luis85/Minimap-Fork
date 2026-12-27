/**
 * Das stille Update beim Entwickeln (remote-control/121): Hat der Dienst (`scripts/dev/app-dienst.mjs`) einen neueren Stand
 * vorgemerkt, beendet sich die App, sobald Ruhe ist, und nach jedem Start sind die vorher offenen Projekte wieder offen.
 * Ohne den Dienst geschieht hier nichts.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { OpenProjects, UpdateRequest } from '../ports/app-update'
import type { WindowConnection } from '../ports/connection'
import type { Disposable } from '../ports/disposable'
import type { Logger } from '../ports/logger'
import type { WindowRegistry } from '../ports/window-registry'
import type { Busy } from '../quit'
import type { appQuitFlow } from './quit-parts'

/**
 * So oft sieht die App nach. Ruhe gilt erst beim zweiten Mal in Folge: Zwischen zwei Nachrichten einer Warteschlange und
 * gleich nach einer Antwort läuft sonst kurz nichts.
 */
export const UPDATE_LOOK_MS = 10_000

interface QuietUpdateParts {
  request: UpdateRequest
  projects: OpenProjects
  registry: Pick<WindowRegistry, 'environmentPages' | 'startPage'>
  busy(): Promise<Busy | undefined>
  /** Ob das Handy den Rechner jetzt erreicht und nach einem Neustart von selbst wieder. */
  sharing(): boolean
  quitting: Pick<ReturnType<typeof appQuitFlow>, 'isQuitting' | 'quitWhen'>
  /** Die vorher offenen Projekte sind offen, soweit es ging. */
  opened(): void
  open(path: AbsolutePath, origin: WindowConnection | null): Promise<void>
  log: Pick<Logger, 'info' | 'error'>
}

export function followQuietUpdate(parts: QuietUpdateParts): Disposable {
  const { request, projects, registry, quitting, log } = parts
  let remembered: string | undefined
  /** Was zuletzt gegen das Update sprach; `calm`: Beim letzten Nachsehen war Ruhe. */
  let last: Busy | 'calm' | undefined
  let expected: boolean | undefined
  let looking = false
  let restored = false

  /** Hält fest, was offen ist; nicht mehr, wenn die Fenster schon zugehen. */
  function remember(): void {
    if (!restored || quitting.isQuitting()) return
    const paths = registry.environmentPages().map(({ environment }) => environment.path)
    const now = JSON.stringify(paths)
    if (now === remembered) return
    projects.save(paths)
    remembered = now
  }

  /** Sagt dem Dienst, ob die Handyseite nach dem nächsten Start antworten muss (122). */
  function expectPhone(): void {
    if (!restored || quitting.isQuitting()) return
    const now = parts.sharing()
    if (now !== expected) request.phoneExpected(now)
    expected = now
  }

  async function calm(): Promise<boolean> {
    const busy = await parts.busy()
    if (busy && busy !== last) log.info('app.update.waits', { reason: busy })
    last = busy ?? 'calm'
    return !busy
  }

  async function look(): Promise<void> {
    remember()
    expectPhone()
    if (!restored || !request.waiting()) return void (last = undefined)
    if (last !== 'calm') return void (await calm())
    await quitting.quitWhen(async () => {
      if (!(await calm())) return false
      remember()
      request.accept()
      log.info('app.update.quits', {})
      return true
    })
  }

  const timer = setInterval(() => {
    if (looking) return
    looking = true
    void look()
      .catch((error: unknown) => log.error('app.update', error))
      .finally(() => (looking = false))
  }, UPDATE_LOOK_MS)

  /** Der erste nimmt den Platz der Startseite ein; ein Ordner, der fehlt, bleibt zu. */
  async function restore(): Promise<void> {
    for (const path of projects.read()) await parts.open(path, registry.startPage())
  }
  void restore()
    .catch((error: unknown) => log.error('app.update.projects', error))
    .finally(() => {
      restored = true
      parts.opened()
    })

  return { dispose: () => clearInterval(timer) }
}
