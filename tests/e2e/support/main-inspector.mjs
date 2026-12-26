// Ausdrücke im Hauptprozess eines Kerns, den die CLI gestartet hat (agenten-zugriff/32): Playwright hängt sich nur an
// Prozesse, die es selbst startet. Der Weg ist der Inspektor von Node (`--inspect=<port>`); je Ausdruck eine
// Verbindung, denn eine offene hielte das Ende des Prozesses auf.
import * as v from 'valibot'

/** Die Antwort auf `/json/list`: Gebraucht wird nur das erste Ziel, der Hauptprozess. */
const targetsSchema = v.looseTuple([v.object({ webSocketDebuggerUrl: v.string() })])

/** Vor jedem Ausdruck: `electron` und `inWindow`, ein Ausdruck in der Seite des einzigen Fensters. */
const PRELUDE = `
const electron = process.getBuiltinModule('node:module').createRequire(process.execPath)('electron')
const windows = () => electron.BrowserWindow.getAllWindows()
const inWindow = (code) => windows()[0].webContents.executeJavaScript(code)
`

/**
 * Wertet `body` (Rumpf einer asynchronen Funktion) im Hauptprozess aus und gibt sein Ergebnis zurück.
 * @param {number} port
 * @param {string} body
 * @returns {Promise<any>}
 */
export async function inMain(port, body) {
  const answer = await fetch(`http://127.0.0.1:${port}/json/list`)
  const [target] = v.parse(targetsSchema, await answer.json())
  const socket = new WebSocket(target.webSocketDebuggerUrl)
  try {
    return await new Promise((done, failed) => {
      socket.addEventListener('error', () => failed(new Error('Der Inspektor des Kerns antwortet nicht.')))
      socket.addEventListener('close', () => failed(new Error('Der Kern endete, bevor der Ausdruck fertig war.')))
      socket.addEventListener('message', ({ data }) => {
        const { error, result } = JSON.parse(String(data))
        // Ohne `result` hat der Inspektor den Ausdruck selbst abgelehnt, etwa beim Ende des Prozesses.
        if (error) failed(new Error(`Der Inspektor lehnt ab: ${error.message}`))
        else if (result.exceptionDetails) failed(new Error(result.exceptionDetails.exception?.description))
        else done(result.result.value)
      })
      socket.addEventListener('open', () => {
        const params = {
          // An `globalThis`: Sonst räumt V8 das wartende Promise manchmal weg („Promise was collected“).
          expression: `(globalThis.e2eAusdruck = (async () => {${PRELUDE}${body}\n})())`,
          awaitPromise: true,
          returnByValue: true
        }
        socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params }))
      })
    })
  } finally {
    socket.close()
  }
}
