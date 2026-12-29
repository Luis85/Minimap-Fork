// Wird nur im Test dem nachgebildeten Claude angefügt.
if (process.env.TEST_MINIMAP_SERVER && process.argv[2] === 'attach') {
  const server = require('node:child_process').spawn(
    process.env.TEST_MINIMAP_SERVER,
    ['--minimap-mcp-server=minimap', '--user-data-dir=' + process.env.TEST_MCP_PROFILE],
    { windowsHide: true }
  )
  // Nur Klassifikation, keine Nutzdaten, Pfade oder Umgebungsvariablen ins Protokoll.
  let rejected = false
  function failed(error) {
    rejected = true
    console.error('Serverfehler', error.code ?? error.name)
    server.kill()
    process.exitCode = 1
    process.stdin.destroy()
  }
  server.on('error', failed)
  server.stdin.on('error', failed)
  server.stderr.on('data', (data) => {
    const line = data.toString()
    const reason = line.includes('Minimap-MCP-Server: Die Eingabe')
      ? 'stdin'
      : line.match(/\b(?:MCP (?:entry|probe) (?:ready|loading)|E[A-Z_]{2,40}|[A-Za-z]+Error)\b/)?.[0]
    console.error('Server stderr', reason ?? 'Ausgabe', data.length)
  })
  const lines = require('node:readline').createInterface({ input: server.stdout })
  let first = true
  lines.on('line', (line) => {
    if (rejected) return
    // Electron schreibt unter Windows beim Start eine Leerzeile. Der Client des MCP-SDK übergeht sie ebenso.
    const startup = first
    first = false
    if (startup && line === '') {
      console.error('Server stdout Leerzeile')
      return
    }
    try {
      const reply = JSON.parse(line)
      const name = reply.result?.serverInfo?.name
      console.error('Server stdout', {
        id: Number(reply.id),
        minimap: name === 'minimap',
        code: typeof reply.error?.code === 'number' ? reply.error.code : null
      })
      if (reply.id !== 1) return
      if (name !== 'minimap') return failed(new Error('initialize'))
      server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')
      console.log('MCP verbunden ' + server.pid)
    } catch (error) {
      console.error('Server stdout ohne JSON', line.length)
      failed(error)
    }
  })
  server.on('close', (code, signal) => {
    console.error('Server beendet', code, signal)
    process.exitCode = process.exitCode || (code ?? 1)
    process.stdin.destroy()
  })
  server.stdin.write(
    JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'claude', version: '1' } }
    }) + '\n'
  )
  process.stdin.on('end', () => server.stdin.end())
}
