/** Namen der registrierten Werkzeuge in der eigenen Schleife. */
import { expect, it } from 'vitest'
import { absolutePath } from '@src/shared/brands'
import { runningTool } from '@src/main/adapters/ollama/tool-events'

it('unterscheidet eigene und fremde MCP-Werkzeuge und übernimmt keine Argumente als Namen', () => {
  const cwd = absolutePath('/repo')
  const call = { id: 'tool', name: 'minimap_send', arguments: { path: 'privat' } }
  expect(runningTool(call, cwd, 'mail')).toMatchObject({ target: 'minimap_send', name: 'mcp__minimap__minimap_send' })
  expect(runningTool({ ...call, name: 'docs__get' }, cwd, 'foreign-mcp')).toMatchObject({
    target: 'docs__get',
    name: 'mcp__docs__get'
  })
  expect(runningTool(call, cwd, undefined).target).toBe('unknown')
})

it.each(['read_file', 'list_dir', 'edit_file', 'write_file'])(
  'bewahrt den eigenen Namen %s unabhängig vom Pfad',
  (name) => {
    const call = { id: 'tool', name, arguments: { path: 'mcp__minimap__view_show' } }
    expect(runningTool(call, absolutePath('/repo'), 'own').name).toBe(name)
  }
)

it('erkennt einen fremden Server namens minimap anhand seiner registrierten Quelle', () => {
  const call = { id: 'tool', name: 'minimap__view_show', arguments: {} }
  expect(runningTool(call, absolutePath('/repo'), 'foreign-mcp').name).toBe('mcp__external.minimap__view_show')
})
