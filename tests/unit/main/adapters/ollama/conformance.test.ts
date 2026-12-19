import { ollamaHttp } from '@src/main/adapters/ollama/http'
import { ollamaConformance } from '@tests/agent-providers/ollama-conformance'
import { fakeOllamaApi } from '@tests/fakes/ollama-api'
import { closedPort, startOllamaServer } from '@tests/fakes/ollama-server'

ollamaConformance('Ollama-Adapter gegen den Fake-Server', async ({ stopped, ...options }) => {
  if (stopped) {
    const port = await closedPort()
    return { api: ollamaHttp(() => port), close: async () => undefined }
  }
  const server = await startOllamaServer(options)
  return { api: ollamaHttp(() => server.port), close: server.close }
})

ollamaConformance('Ersatz für den Port', async ({ stopped, ...options }) => ({
  api: fakeOllamaApi({ ...options, state: stopped ? 'stopped' : 'running' }),
  close: async () => undefined
}))
