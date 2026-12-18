// Hilfen für die Eigenschaften des MCP-Endpunkts (mcp-server/03, 04): ein freier Port des Systems, ob dort jemand
// annimmt, und der Token aus den Nutzerdaten, wie ihn ein Agent über `MINIMAP_MCP_TOKEN` bekäme.
import { readFile } from 'node:fs/promises'
import { createConnection, createServer } from 'node:net'
import { join } from 'node:path'
import { e2eRoot } from './harness.mjs'

/** Ein Port, den das System gerade frei gibt; parallele Teile treffen so nicht auf denselben. */
export function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      const port = typeof address === 'object' && address ? address.port : 0
      server.close(() => resolve(port))
    })
  })
}

/** Ob auf dem Port jemand annimmt: die Grenze, an der ein Client den Endpunkt erreicht. */
export function accepts(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port })
    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

/** Der Token des Endpunkts aus der Datei in den Nutzerdaten (`userData/mcp-endpoint/token`). */
export async function endpointToken() {
  return (await readFile(join(e2eRoot, 'profile', 'mcp-endpoint', 'token'), 'utf8')).trim()
}
