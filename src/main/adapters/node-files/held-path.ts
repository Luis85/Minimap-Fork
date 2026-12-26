/**
 * Pfade über einen offenen Griff (agenten-zugriff/65, M2-68), nur unter Linux: `/proc/self/fd/<n>` führt immer zu dem
 * Ordner, der offen ist, gleich was inzwischen an seinem Pfad liegt. `door.ts` greift so zu, und `real-places.ts` liest
 * daran, wo der Ordner wirklich liegt.
 */

/** Der offene Ordner oder die offene Datei selbst. */
export const held = (fd: number): string => `/proc/self/fd/${fd}`

/** Der Eintrag `name` im offenen Ordner. */
export const heldEntry = (fd: number, name: string): string => `${held(fd)}/${name}`

const HELD = /^(\/proc\/self\/fd\/\d+)(?:\/([^/]+))?$/

/** Die Teile eines solchen Pfads; `undefined` für jeden anderen. */
export function heldParts(path: string): { base: string; name: string | undefined } | undefined {
  const [, base, name] = HELD.exec(path) ?? []
  return base === undefined ? undefined : { base, name }
}
