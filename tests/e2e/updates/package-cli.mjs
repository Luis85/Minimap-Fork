// Die CLI ist ein eigener Prozess. „serve“ würde zusätzlich die Haupt-EXE starten und könnte verdecken,
// dass der Updater das Programm unter resources/bin übersieht. Darum antwortet hier eine Test-Pipe
// erst nach dem Beenden der App auf den Statusabruf des installierten Programms.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { dirname, join } from 'node:path'
import { createInterface } from 'node:readline'

export async function withPackageCli(exe, project, env, check) {
  const cli = join(dirname(exe), 'resources', 'bin', 'minimap.exe')
  const directory = join(env.APPDATA, 'Minimap', 'agent-api')
  const address = String.raw`\\.\pipe\update-` + randomUUID()
  mkdirSync(directory, { recursive: true })
  writeFileSync(join(directory, 'door.json'), JSON.stringify({ address }))
  const server = createServer()
  await once(server.listen(address), 'listening')
  let child
  let socket
  try {
    const options = { signal: AbortSignal.timeout(15000) }
    const connected = once(server, 'connection', options)
    child = spawn(cli, ['core', 'status', '--json'], { cwd: project, env, windowsHide: true })
    const exited = once(child, 'close')
    let output = ''
    child.stdout.on('data', (chunk) => {
      output += chunk
    })
    const [pipe] = await Promise.race([
      connected,
      exited.then(() => {
        throw new Error('CLI vor der Anfrage beendet')
      })
    ])
    socket = pipe
    const [line] = await once(createInterface({ input: pipe }), 'line', options)
    const request = JSON.parse(line)
    assert.equal(request.operation, 'core.status')
    assert.deepEqual(Object.keys(request.tokens), [])
    await check(child.pid)
    assert.equal(child.exitCode, null)
    pipe.end(JSON.stringify({ apiVersion: request.apiVersion, ok: false, reason: 'app-not-running' }) + '\n')
    const [code] = await exited
    assert.equal(code, 5)
    assert.equal(JSON.parse(output).reason, 'app-not-running')
  } finally {
    socket?.destroy()
    server.close()
    if (child?.exitCode === null && child.signalCode === null) child.kill()
  }
}
