/** Liest, was in `main.log` dazukommt, auch über den Wechsel zu `main.previous.log` hinweg. */
import { closeSync, fstatSync, openSync, readSync } from 'node:fs'
import { join } from 'node:path'

interface Place {
  inode: number
  size: number
}

/** Liest eine Datei ab `from`; `undefined`, wenn es sie nicht gibt. */
function readFrom(path: string, from: (place: Place) => number): (Place & { bytes: Buffer }) | undefined {
  let file: number
  try {
    file = openSync(path, 'r')
  } catch {
    return undefined
  }
  try {
    const { ino: inode, size } = fstatSync(file)
    const start = from({ inode, size })
    const bytes = Buffer.alloc(Math.max(0, size - start))
    return { inode, size, bytes: bytes.subarray(0, readSync(file, bytes, 0, bytes.length, start)) }
  } finally {
    closeSync(file)
  }
}

/** Jeder Aufruf gibt die ganzen Zeilen, die seit dem vorigen dazukamen; der erste merkt sich nur das Ende. */
export function followLog(folder: string): () => string[] {
  const [current, previous] = [join(folder, 'main.log'), join(folder, 'main.previous.log')]
  const first = readFrom(current, ({ size }) => size)
  let inode = first?.inode
  let at = first?.size ?? 0
  let rest: Buffer = Buffer.alloc(0)

  return () => {
    const now = readFrom(current, (place) => (place.inode === inode && place.size >= at ? at : 0))
    if (!now) return []
    // Die Datei wurde zur vorigen: Dort steht noch, was vor dem Wechsel dazukam.
    const isNew = now.inode !== inode
    const old = isNew ? readFrom(previous, (place) => (place.inode === inode ? at : place.size))?.bytes : undefined
    const bytes = Buffer.concat([rest, old ?? Buffer.alloc(0), now.bytes])
    inode = now.inode
    at = now.size
    // An Bytes geteilt, nicht an Text: Ein Umlaut am Rand bliebe sonst halb.
    const end = bytes.lastIndexOf('\n') + 1
    rest = bytes.subarray(end)
    return bytes.subarray(0, end).toString('utf8').split('\n').filter(Boolean)
  }
}
