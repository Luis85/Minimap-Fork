// Messung für `--affected` (testing/110), nur mit MINIMAP_E2E_IMPACT=1: Hauptprozess und Fenster zählen von
// ihrem ersten Skript an, welche Funktionen laufen (V8 Precise Coverage). Der Hauptprozess über `node:inspector`
// im eigenen Prozess, jedes Fenster über `webContents.debugger`, angehängt, bevor es lädt (V8 stellt die Messung
// auch nach einem Wechsel des Renderer-Prozesses wieder her). Das Gerüst holt die Zahlen über
// `globalThis.__minimapImpact` ab (tests/e2e/support/impact.mjs); jedes Abholen setzt die Zähler zurück.
// Muss in main.ts vor allen anderen Modulen stehen.
import { app, type WebContents } from 'electron'
import { Session } from 'node:inspector'

type Covered = { url: string; functions: { functionName: string; ranges: { startOffset: number; count: number }[] }[] }

const START = ['Profiler.startPreciseCoverage', { callCount: true, detailed: false }] as const

/** Nur der gebündelte Code der App, nur Funktionen, die liefen: Das hält die Antwort klein. */
function executed(result: Covered[]): Covered[] {
  return result
    .filter(({ url }) => url.startsWith('file:') || url.startsWith('app:'))
    .map(({ url, functions }) => ({
      url,
      functions: functions
        .filter(({ ranges }) => ranges[0] !== undefined && ranges[0].count > 0)
        .map(({ functionName, ranges }) => ({ functionName, ranges: ranges.slice(0, 1) }))
    }))
    .filter(({ functions }) => functions.length > 0)
}

function measure(): void {
  const session = new Session()
  session.connect()
  const post = <T>(method: string, params?: object): Promise<T> =>
    new Promise((done, fail) => {
      session.post(method, params ?? {}, (error, result) => (error ? fail(error) : done(result as T)))
    })
  void post('Profiler.enable')
  void post(...START)

  const windows = new Set<WebContents>()
  // Fremde Seiten im eingebauten Browser (Gäste) bleiben außen vor; sie hängen selbst einen Debugger an.
  app.on('web-contents-created', (_event, contents) => {
    if (contents.getType() !== 'window') return
    try {
      contents.debugger.attach('1.3')
    } catch {
      return
    }
    windows.add(contents)
    contents.once('destroyed', () => windows.delete(contents))
    void contents.debugger
      .sendCommand('Profiler.enable')
      .then(() => contents.debugger.sendCommand(...START))
      .catch(() => undefined)
  })

  const fromWindow = async (contents: WebContents): Promise<Covered[]> => {
    try {
      // Ein Fenster, das gerade schließt, antwortet womöglich nie.
      const taken = contents.debugger.sendCommand('Profiler.takePreciseCoverage') as Promise<{ result: Covered[] }>
      const late = new Promise<{ result: Covered[] }>((done) => setTimeout(() => done({ result: [] }), 5_000))
      const { result } = await Promise.race([taken, late])
      return executed(result)
    } catch {
      // Ein Fenster, das gerade zugeht, liefert nichts mehr.
      return []
    }
  }
  ;(globalThis as Record<string, unknown>)['__minimapImpact'] = async (): Promise<Covered[]> => {
    const { result } = await post<{ result: Covered[] }>('Profiler.takePreciseCoverage')
    const fromWindows = await Promise.all([...windows].filter((contents) => !contents.isDestroyed()).map(fromWindow))
    return [...executed(result), ...fromWindows.flat()]
  }
}

if (process.env['MINIMAP_E2E_IMPACT'] === '1') measure()
