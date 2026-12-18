import type { McpServerMessages } from '../de/mcp-server'

export const mcpServer: McpServerMessages = {
  states: {
    off: () => 'off',
    starting: () => 'starting',
    running: (port: number) => `running on port ${port}`,
    'port-in-use': () => 'port in use',
    'bind-failed': () => 'failed',
    stopped: () => 'stopped'
  },
  startupPortInUse: (port: number) => `MCP endpoint not started: port ${port} in use`,
  startupPortInUseDetail: 'Choose another port under Settings → MCP servers.'
}
