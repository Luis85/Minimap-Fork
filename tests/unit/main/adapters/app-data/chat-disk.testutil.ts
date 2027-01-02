/**
 * Eine Platte im Speicher für die Dateien der Chats, die an jeder Stelle ausfallen kann (remote-control/375). Jeder
 * Schritt zählt; `dies` beendet Minimap mitten in einem, `fails` lässt einen scheitern, ohne dass Minimap endet.
 */
import type { ChatFiles } from '@src/main/ports/chat-files'

export class Gone extends Error {}
const pause = () => new Promise((resolve) => setImmediate(resolve))

const NOTHING_OLD: ChatFiles['old'] = { stamp: () => ({ value: '' }), drop: async () => ({ value: '' }) }

export function memoryDisk(files = new Map<string, string>(), old = NOTHING_OLD) {
  let steps = 0
  let dies = Infinity
  let isDead = false
  let renewals = 0
  let fails: (() => boolean | 'nachher') | undefined
  let failsReading: (() => boolean) | undefined
  const failed = { reason: 'storage' } as const

  /** `half`: was nach einem Abbruch mitten darin dasteht. */
  function step(whole: () => void, half: () => void = () => undefined): boolean {
    if (isDead) throw new Gone()
    steps += 1
    if (steps >= dies) {
      isDead = true
      // Drei Ausgänge reihum: nichts, ein Teil oder alles, nur ohne Bestätigung.
      if (steps % 3 === 1) half()
      if (steps % 3 === 2) whole()
      throw new Gone()
    }
    const isFailing = fails?.()
    if (isFailing) {
      // `nachher`: Es steht schon da, nur die Bestätigung scheitert, etwa beim Ordner nach dem Umbenennen.
      if (isFailing === 'nachher') whole()
      else half()
      return false
    }
    whole()
    return true
  }
  const port: ChatFiles = {
    names: () => ({ value: [...files.keys()].filter((name) => !name.endsWith('.neu')) }),
    read: (name) => (failsReading?.() ? failed : { value: files.get(name) }),
    write: (name, text) => (step(() => files.set(name, text)) ? { value: true } : failed),
    append: (name, text) => {
      const before = files.get(name) ?? ''
      const cut = Math.floor(text.length / 2)
      const isDone = step(
        () => files.set(name, before + text),
        () => files.set(name, before + text.slice(0, cut))
      )
      return isDone ? { value: true } : failed
    },
    async writeLater(name, parts, wanted) {
      let text = ''
      // Wie das Öffnen der Datei: Bis zum ersten Teil geht der Chat schon weiter.
      await pause()
      for await (const part of parts) text += part
      if (isDead) return new Promise<never>(() => undefined)
      await pause()
      if (!wanted()) return { value: false }
      try {
        // Halb geschrieben bleibt nur der Entwurf; dass er nie die heile Datei ersetzt, prüft `chat-files-full-disk.platform.test.ts`.
        const isDone = step(
          () => files.set(name, text),
          () => files.set(`${name}.spaeter.neu`, text.slice(0, text.length / 2))
        )
        if (!isDone) return failed
        renewals += 1
        return { value: true }
      } catch {
        // Minimap ist fort: Darauf antwortet niemand mehr.
        return new Promise<never>(() => undefined)
      }
    },
    remove: (name) => (step(() => files.delete(name)) ? { value: true } : failed),
    setAside(name, aside) {
      step(() => {
        files.set(aside, files.get(name)!)
        files.delete(name)
      })
      // Wie im Betrieb zählt, wo sie liegt, auch wenn nur die Bestätigung des Ordners scheitert.
      return files.has(aside) && !files.has(name) ? { value: true } : failed
    },
    old
  }
  return {
    port,
    files,
    steps: () => steps,
    /** So oft ersetzte ein im Hintergrund geschriebener Chat den vorigen. */
    renewals: () => renewals,
    dieAt: (at: number) => (dies = at),
    failWhen: (when: typeof fails) => (fails = when),
    failReadWhen: (when: typeof failsReading) => (failsReading = when)
  }
}
