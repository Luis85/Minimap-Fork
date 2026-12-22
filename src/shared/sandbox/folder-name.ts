/**
 * Die Namen im Sandbox-Ordner (ADR 0045): `sandbox-<6 Zeichen>` für eine fertige Sandbox, `.anlegen-<6 Zeichen>` für
 * eine, die gerade entsteht oder deren Anlegen abbrach.
 */

/** 32 Zeichen, je Byte also ohne Schieflage; ohne `l`, `o`, `0` und `1`, die sich verlesen. */
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789'

/** So viele Zeichen hat eine Kennung. */
export const SANDBOX_ID_LENGTH = 6

export const SANDBOX_ID = /^[a-km-np-z2-9]{6}$/

/** Die Kennung zu zufälligen Bytes, je Zeichen eines. */
export const sandboxIdFrom = (bytes: Uint8Array): string =>
  Array.from(bytes.subarray(0, SANDBOX_ID_LENGTH), (byte) => ALPHABET.charAt(byte % ALPHABET.length)).join('')

export const sandboxFolderName = (id: string): string => `sandbox-${id}`
export const stagingFolderName = (id: string): string => `.anlegen-${id}`

/** Die Kennung im Namen eines Sandbox-Ordners; `undefined` für jeden anderen Namen. */
export function sandboxIdOf(folderName: string): string | undefined {
  const id = folderName.startsWith('sandbox-') ? folderName.slice('sandbox-'.length) : ''
  return SANDBOX_ID.test(id) ? id : undefined
}
