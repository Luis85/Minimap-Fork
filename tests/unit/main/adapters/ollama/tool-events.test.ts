/** Namen der registrierten Werkzeuge in der eigenen Schleife. */
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { runningTool } from '@src/main/adapters/ollama/tool-events'

it('unterscheidet eigene und fremde MCP-Werkzeuge und übernimmt keine Argumente als Namen', () => {
  const cwd = absolutePath('/repo')
  const call = { id: 'tool', name: 'minimap_send', arguments: { path: 'privat' } }
  expect(runningTool(call, cwd, 'mail').target).toBe('mcp__minimap__minimap_send')
  expect(runningTool({ ...call, name: 'docs__get' }, cwd, 'foreign-mcp').target).toBe('mcp__docs__get')
  expect(runningTool(call, cwd, undefined).target).toBe('unknown')
})
