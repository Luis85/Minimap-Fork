/** Einstieg von src/main/mcp-endpoint: nur, was andere Ordner brauchen (architecture/108). */
export { createMcpEndpoint, type McpEndpoint, type McpEndpointParts } from './endpoint'
export { withEnvironment } from './environment'
export { mountWhileOn } from './switch'
export { createProjectSetup, type ProjectSetup } from './project/setup'
