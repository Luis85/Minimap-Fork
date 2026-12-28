// Wird nur im Test dem nachgebildeten Claude angefügt.
if (process.env.TEST_MINIMAP_SERVER && process.argv[2] === 'attach') {
  const server = require('node:child_process').spawn(process.env.TEST_MINIMAP_SERVER, [
    '--minimap-mcp-server=minimap',
    '--user-data-dir=' + process.env.TEST_MCP_PROFILE
  ])
  const lines = require('node:readline').createInterface({ input: server.stdout })
  lines.on('line', (line) => {
    const reply = JSON.parse(line)
    if (reply.id === 1 && reply.result?.serverInfo?.name === 'minimap') {
      server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n')
      console.log('MCP verbunden ' + server.pid)
    }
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
  server.on('exit', () => process.exit(0))
}
