// Die Seiten einer gestarteten App über das Chrome DevTools Protocol, für die
// Rauchtests der Pakete unter Windows, macOS und Linux. Die
// App läuft mit `--remote-debugging-port=0`.
import { createInterface } from 'node:readline'
import { setTimeout as pause } from 'node:timers/promises'
import * as v from 'valibot'

const browserSchema = v.object({ webSocketDebuggerUrl: v.string() })
const targetsSchema = v.array(v.looseObject({ type: v.string() }))

/** Fragt `probe`, bis `ok` gilt oder die Zeit um ist; Fehler zählen als „noch nicht“. */
export async function until(probe, ok, timeout) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    try {
      const value = await probe()
      if (ok(value)) return value
    } catch {
      /* noch nicht bereit */
    }
    await pause(250)
  }
  return undefined
}

/** Der Wert einer Antwort auf `Runtime.evaluate`; eine Ausnahme in der Seite wird zum Fehler. */
function evaluationValue(result) {
  const answer = result ?? {}
  if (answer.exceptionDetails) throw evaluationError(answer.exceptionDetails)
  return answer.result?.value
}

function evaluationError(details) {
  return new Error(details.exception?.description ?? details.text)
}

/** Nur der gestartete Prozess nennt die Adresse samt Kennung seines Browsers. */
function browserAddress(app) {
  let endpoint
  createInterface({ input: app.stderr }).on('line', (line) => {
    const match = /^DevTools listening on (ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\/[\w-]+)$/.exec(line)
    if (match?.[1]) endpoint ??= new URL(match[1])
  })
  return () => endpoint
}

export function devtools(app) {
  const address = browserAddress(app)
  const exited = () => app.exitCode !== null || app.signalCode !== null
  const liveBrowser = () => (exited() ? undefined : address())
  /** Offene Verbindungen zu den Seiten, nach Ziel. */
  const connections = new Map()

  async function targets() {
    const browser = liveBrowser()
    if (!browser) throw new Error('Die gestartete App ist nicht erreichbar.')
    const base = `http://${browser.host}/json`
    const list = v.parse(targetsSchema, await (await fetch(`${base}/list`)).json())
    // Nach dem Lesen prüfen: Der Port könnte inzwischen neu vergeben sein.
    const version = v.parse(browserSchema, await (await fetch(`${base}/version`)).json())
    if (exited() || version.webSocketDebuggerUrl !== browser.href)
      throw new Error('Der DevTools-Port gehört nicht mehr zur gestarteten App.')
    return list.filter((target) => target.type === 'page')
  }

  async function waitForPort() {
    const started = Date.now()
    await until(() => address() || exited(), Boolean, 30_000)
    if (!liveBrowser()) throw new Error('Das Paket hat keinen nutzbaren DevTools-Port gemeldet.')
    // Unter Windows gilt die Startfrist für Port und erstes Fenster zusammen.
    return process.platform === 'win32' ? started + 30_000 - Date.now() : 30_000
  }

  /** Wartet auf eine Seite und gibt `evaluate` dafür. */
  async function page(wanted) {
    const remaining = await waitForPort()
    const target = await until(async () => (await targets()).find(wanted), Boolean, remaining)
    if (!target) throw new Error('Kein Fenster der App erschienen.')
    return connect(target)
  }

  async function connect(target) {
    if (connections.has(target.id)) return connections.get(target.id)
    const socket = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((done, broke) => {
      socket.onopen = done
      socket.onerror = broke
    })
    let id = 0
    const pending = new Map()
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data)
      pending.get(message.id)?.(message)
      pending.delete(message.id)
    }
    const view = {
      id: target.id,
      async evaluate(expression) {
        const n = ++id
        const answer = new Promise((done, broke) => {
          pending.set(n, done)
          // Eine Seite, die gerade schließt, antwortet nie.
          setTimeout(() => broke(new Error('Keine Antwort der Seite.')), 5_000).unref()
        })
        socket.send(
          JSON.stringify({
            id: n,
            method: 'Runtime.evaluate',
            params: { expression, returnByValue: true, awaitPromise: true }
          })
        )
        const { result, error } = await answer
        if (error) throw new Error(error.message)
        return evaluationValue(result)
      },
      close() {
        // Das Fenster darf schon schließen, bevor es die Antwort sendet.
        const closed = new Promise((done) => socket.addEventListener('close', done, { once: true }))
        return Promise.race([view.evaluate('window.close(), 1'), closed])
      }
    }
    socket.onclose = () => connections.delete(target.id)
    connections.set(target.id, view)
    return view
  }

  return { targets, page, connect }
}
