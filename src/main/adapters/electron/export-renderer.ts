/**
 * Port `ExportRenderer` mit Electron (agent-driven-interactions/24): Ein unsichtbares Fenster in einer eigenen,
 * flüchtigen Partition lädt das HTML des Exportstands als `data:`-Adresse, ohne JavaScript, ohne Preload, ohne Node
 * und in der Sandbox. Jede Anfrage außer dieser einen Seite ist gesperrt, ebenso Navigation, neue Fenster,
 * Berechtigungen und Downloads. PDF kommt aus `printToPDF`, PNG aus `Page.captureScreenshot` über die ganze Seite.
 * Danach geht das Fenster zu; jeder Schritt hat eine Zeitgrenze.
 */
import { BrowserWindow, session as electronSession } from 'electron'
import { refuse } from '../../../shared/interactions/reasons'
import type { ExportRenderer } from '../../ports/interaction-export'

/** So lange darf eine Darstellung samt Laden höchstens dauern. */
const RENDER_LIMIT_MS = 15_000
const WIDTH = 1024
const HEIGHT = 768

function withLimit<T>(work: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), RENDER_LIMIT_MS)
    work.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error instanceof Error ? error : new Error('failed'))
      }
    )
  })
}

/**
 * Die eine flüchtige Partition der Exporte (ohne `persist:`): Sie lädt nur die `data:`-Seiten, die gerade
 * dargestellt werden (`allowed`), und erlaubt keine Berechtigung und keinen Download.
 */
function lockedSession(allowed: ReadonlySet<string>) {
  const partition = electronSession.fromPartition('minimap-export', { cache: false })
  partition.webRequest.onBeforeRequest((details, callback) => callback({ cancel: !allowed.has(details.url) }))
  partition.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  partition.setPermissionCheckHandler(() => false)
  partition.on('will-download', (event) => event.preventDefault())
  return partition
}

async function pngOf(window: BrowserWindow): Promise<Uint8Array> {
  const cdp = window.webContents.debugger
  cdp.attach('1.3')
  try {
    const metrics = (await cdp.sendCommand('Page.getLayoutMetrics')) as { cssContentSize?: { height?: number } }
    const height = Math.min(Math.max(Math.ceil(metrics.cssContentSize?.height ?? HEIGHT), 1), 16_000)
    const shot = (await cdp.sendCommand('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: WIDTH, height, scale: 1 }
    })) as { data: string }
    return Buffer.from(shot.data, 'base64')
  } finally {
    cdp.detach()
  }
}

export function electronExportRenderer(): ExportRenderer {
  const allowed = new Set<string>()
  let partition: ReturnType<typeof lockedSession> | undefined
  return {
    async render(html, format) {
      const url = `data:text/html;charset=utf-8;base64,${Buffer.from(html, 'utf8').toString('base64')}`
      partition ??= lockedSession(allowed)
      allowed.add(url)
      const window = new BrowserWindow({
        show: false,
        width: WIDTH,
        height: HEIGHT,
        webPreferences: {
          session: partition,
          javascript: false,
          sandbox: true,
          contextIsolation: true,
          nodeIntegration: false,
          webSecurity: true,
          spellcheck: false
        }
      })
      const contents = window.webContents
      contents.setWindowOpenHandler(() => ({ action: 'deny' }))
      contents.on('will-navigate', (event) => event.preventDefault())
      try {
        await withLimit(window.loadURL(url))
        const bytes = await withLimit(format === 'pdf' ? contents.printToPDF({ printBackground: true }) : pngOf(window))
        return { bytes: new Uint8Array(bytes) }
      } catch {
        return refuse('unavailable')
      } finally {
        allowed.delete(url)
        window.destroy()
        void partition.clearStorageData().catch(() => undefined)
      }
    }
  }
}
