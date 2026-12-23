/** Was eine Taste am Whiteboard tut (app-whiteboards/02). Beim Schreiben fragt niemand hier nach. */
import { TOOLS, type Tool } from './tools'

export type WhiteboardAction = { kind: 'close' } | { kind: 'undo' } | { kind: 'tool'; tool: Tool }

type KeyInput = Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'>

export function whiteboardKey(input: KeyInput): WhiteboardAction | undefined {
  if (input.altKey) return undefined
  const key = input.key.toUpperCase()
  if (input.ctrlKey || input.metaKey) return key === 'Z' && !input.shiftKey ? { kind: 'undo' } : undefined
  if (key === 'ESCAPE') return { kind: 'close' }
  const picked = TOOLS.find((tool) => tool.key === key)
  return picked && { kind: 'tool', tool: picked.id }
}
