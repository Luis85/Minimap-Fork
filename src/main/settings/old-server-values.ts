/**
 * Klartext der MCP-Server von Ollama, der an der alten Stelle bleibt, solange er nicht umzieht (app-rahmen/133, E134),
 * mit einem Verweis nur für diesen Lauf. Ein solcher Verweis darf in keine Datei: Der nächste Lauf kennt ihn nicht.
 */
import { randomUUID } from 'node:crypto'
import type { SecretRef } from '../../shared/setting-definitions/secret'

export function createOldValues() {
  const byPlace = new Map<string, SecretRef>()
  const values = new Map<string, { value: string; place: string }>()
  /** Womit ein solcher Verweis nach dem Umzug weitergeht: Ein offenes Formular schickt ihn vielleicht noch. */
  const moved = new Map<string, SecretRef>()
  return {
    refTo(place: string, value: string): SecretRef {
      const id = JSON.stringify([place, value])
      const ref = byPlace.get(id) ?? { secret: randomUUID() }
      byPlace.set(id, ref)
      values.set(ref.secret, { value, place })
      return ref
    },
    valueOf: ({ secret }: SecretRef) => values.get(secret)?.value,
    follow: (ref: SecretRef) => moved.get(ref.secret) ?? ref,
    settle(refs: Readonly<Record<string, SecretRef>>): void {
      for (const [id, { place }] of values) {
        const ref = refs[place]
        if (ref) moved.set(id, ref)
        if (ref) values.delete(id)
      }
    }
  }
}
