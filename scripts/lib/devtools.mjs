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
  for (let left = timeout; left > 0; left = end - Date.now()) {
    try {
      const value = await probe(end)
      if (ok(value) && Date.now() < end) return value
    } catch {
      /* noch nicht bereit */
    }
    await pauseBeforeRetry(end)
  }
  return undefined
}

async function pauseBeforeRetry(end) {
  const left = end - Date.now()
  if (left > 0) await pause(Math.min(250, left))
}

function remaining(end) {
  const left = end - Date.now()
  if (left <= 0) throw new Error('Die DevTools-Frist ist abgelaufen.')
  return left
}

/** Auch der Antwortkörper und der Verbindungsaufbau müssen in die laufende Frist passen. */
async function within(end, run) {
  const left = remaining(end)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(new Error('Die DevTools-Frist ist abgelaufen.')), left)
  try {
    const result = await run(controller.signal)
    // Nach einer blockierten Ereignisschleife kann die Antwort dem Zeitgeber zuvorkommen.
    remaining(end)
    return result
  } finally {
    clearTimeout(timer)
  }
}

function json(url, end) {
  return within(end, async (signal) => (await fetch(url, { signal, redirect: 'error' })).json())
}

function waitForOpen(socket, end) {
  return within(
    end,
    (signal) =>
      new Promise((done, broke) => {
        signal.addEventListener('abort', () => broke(signal.reason), { once: true })
        socket.onopen = done
        socket.onerror = broke
        socket.onclose = broke
      })
  )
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

  function currentBrowser() {
    const browser = liveBrowser()
    if (!browser) throw new Error('Die gestartete App ist nicht erreichbar.')
    return browser
  }

  // Nach dem Lesen oder Verbinden prüfen: Der Port könnte inzwischen neu vergeben sein.
  async function verify(browser, end) {
    const version = v.parse(browserSchema, await json(`http://${browser.host}/json/version`, end))
    if (exited() || version.webSocketDebuggerUrl !== browser.href)
      throw new Error('Der DevTools-Port gehört nicht mehr zur gestarteten App.')
  }

  async function targets(end = Date.now() + 5_000) {
    const browser = currentBrowser()
    const list = v.parse(targetsSchema, await json(`http://${browser.host}/json/list`, end))
    await verify(browser, end)
    return list.filter((target) => target.type === 'page')
  }

  async function waitForPort() {
    const started = Date.now()
    await until(() => address() || exited(), Boolean, 30_000)
    if (!liveBrowser()) throw new Error('Das Paket hat keinen nutzbaren DevTools-Port gemeldet.')
    // Unter Windows gilt die Startfrist für Port und erstes Fenster zusammen.
    return (process.platform === 'win32' ? started : Date.now()) + 30_000
  }

  /** Wartet auf eine Seite und gibt `evaluate` dafür. */
  async function page(wanted) {
    const end = await waitForPort()
    const target = await until(async () => (await targets(end)).find(wanted), Boolean, end - Date.now())
    if (!target) throw new Error('Kein Fenster der App erschienen.')
    return connect(target, end)
  }

  async function openSocket(target, end) {
    const browser = currentBrowser()
    const url = new URL(target.webSocketDebuggerUrl)
    if (url.origin !== browser.origin) throw new Error('Das Fenster gehört nicht zum DevTools-Port der App.')
    const socket = new WebSocket(url)
    try {
      await waitForOpen(socket, end)
      await verify(browser, end)
      if (socket.readyState !== WebSocket.OPEN) throw new Error('Die Seite wurde bereits geschlossen.')
      return socket
    } catch (error) {
      socket.close()
      throw error
    }
  }

  async function connect(target, end = Date.now() + 5_000) {
    remaining(end)
    if (connections.has(target.id)) return connections.get(target.id)
    const socket = await openSocket(target, end)
    let id = 0
    const pending = new Map()
    socket.onmessage = (event) => {
      const message = JSON.parse(event.data)
      pending.get(message.id)?.(message)
    }

    async function evaluate(expression, deadline = Infinity, closing = false) {
      const n = ++id
      // Das Fenster darf schon schließen, bevor es die Antwort sendet.
      const closed = () => pending.get(n)?.({})
      const send = (signal) =>
        new Promise((done, broke) => {
          pending.set(n, done)
          if (closing) socket.addEventListener('close', closed, { once: true })
          signal.addEventListener('abort', () => broke(signal.reason), { once: true })
          socket.send(
            JSON.stringify({
              id: n,
              method: 'Runtime.evaluate',
              params: { expression, returnByValue: true, awaitPromise: true }
            })
          )
        })
      try {
        const { result, error } = await within(Math.min(deadline, Date.now() + 5_000), send)
        if (error) throw new Error(error.message)
        return evaluationValue(result)
      } finally {
        pending.delete(n)
        if (closing) socket.removeEventListener('close', closed)
      }
    }
    const view = {
      id: target.id,
      evaluate,
      close: (deadline) => evaluate('window.close(), 1', deadline, true)
    }
    socket.onclose = () => connections.delete(target.id)
    connections.set(target.id, view)
    return view
  }

  return { targets, page, connect }
}
