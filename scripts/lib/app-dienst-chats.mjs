/**
 * Die Kopie der Chats vor einem Update der App (remote-control/129). Ein neuer Stand kann ihr Format erweitern, und der
 * vorige liest sie dann nicht mehr; beim Rückfall setzt der Dienst darum die Kopie ein. Beides nur, während keine App
 * läuft. Neben ihr zeigt eine Probe nur, ob das Kopieren gelingt: Die App schreibt weiter, und eingesetzt wird sie nie.
 */
import { lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Was zu den Chats gehört, unter den App-Daten: je Chat eine Datei (remote-control/375), der alte gemeinsame Bestand samt
 * Ende, Wahl und Gerät, und der Kontext von Ollama. Alles zusammen: Der Stand des Umzugs passt nur zu seinem Bestand.
 */
const CHATS = [
  'native-chats',
  'native-sessions.json',
  'native-sessions-tail.json',
  'native-owner-options.json',
  'native-allowed-by.json',
  'ollama'
]
/** So viele Kopien bleiben liegen, und ebenso viele Stände gescheiterter Fassungen. */
export const KEPT = 3

/** Datei, Ordner oder nichts. Was sich nicht ansehen lässt, ist ein Fehler und nicht „nichts“. */
function kindOf(path) {
  const found = lstatSync(path, { throwIfNoEntry: false })
  if (!found) return undefined
  return found.isDirectory() ? 'folder' : 'file'
}

function copy(from, to) {
  if (kindOf(from) !== 'folder') return writeFileSync(to, readFileSync(from), { mode: 0o600, flush: true })
  mkdirSync(to, { mode: 0o700 })
  for (const name of readdirSync(from)) copy(join(from, name), join(to, name))
}

/** Legt die Chats aus `from` als neuen Ordner `to` an, erst vollständig daneben, dann unter seinem Namen. */
function copyChats(from, to) {
  const draft = `${to}.neu`
  rmSync(draft, { recursive: true, force: true })
  mkdirSync(draft, { recursive: true, mode: 0o700 })
  for (const name of CHATS) if (kindOf(join(from, name))) copy(join(from, name), join(draft, name))
  rmSync(to, { recursive: true, force: true })
  renameSync(draft, to)
}

/** Setzt einen Teil der Chats ein. Das Bisherige weicht erst, wenn das Neue vollständig danebenliegt. */
function replace(from, to) {
  const [next, old] = [`${to}.neu`, `${to}.alt`]
  for (const path of [next, old]) rmSync(path, { recursive: true, force: true })
  if (kindOf(from)) copy(from, next)
  // Eine Datei ersetzt `rename` in einem Schritt, einen Ordner nicht.
  if (kindOf(next) !== 'file' && kindOf(to)) renameSync(to, old)
  if (kindOf(next)) renameSync(next, to)
  rmSync(old, { recursive: true, force: true })
}

/**
 * Bringt ein Einsetzen zu Ende, das zwischen den beiden Umbenennungen abbrach: Das Neue lag da schon vollständig daneben.
 * Ohne das fände die App keinen Ordner und finge mit dem alten Bestand von vorn an.
 */
function finish(to) {
  const [next, old] = [`${to}.neu`, `${to}.alt`]
  if (!kindOf(to) && kindOf(old) && kindOf(next)) renameSync(next, to)
}

/** `data`: der Ordner der App-Daten · `folder`: wo die Kopien liegen · `now`: die Uhr für ihre Namen. */
export function chatCopies({ data, folder, now }) {
  for (const name of CHATS) finish(join(data, name))
  const stamp = () => new Date(now()).toISOString().replaceAll(/[:.]/g, '-')
  const place = (kind, target) => join(folder, `${kind}-${stamp()}-${target.slice(0, 10)}`)
  const all = (kind) =>
    readdirSync(folder)
      .filter((name) => name.startsWith(`${kind}-`) && !name.endsWith('.neu'))
      .toSorted()
  /** Die Namen beginnen mit der Zeit: Die letzten sind die neuesten. */
  function tidy(kind) {
    for (const name of all(kind).slice(0, -KEPT)) rmSync(join(folder, name), { recursive: true, force: true })
  }

  return {
    /** Kopiert die Chats vor dem Update auf `target` und nennt den Ordner; wirft, wenn das nicht vollständig gelingt. */
    save(target) {
      if (kindOf(data) !== 'folder') throw Error(`${data} fehlt`)
      const copied = place('vor', target)
      copyChats(data, copied)
      // Je Stand genügt eine: Die Probe und ein zweiter Anlauf verdrängen keine ältere Kopie.
      for (const name of all('vor'))
        if (name.endsWith(`-${target.slice(0, 10)}`) && join(folder, name) !== copied)
          rmSync(join(folder, name), { recursive: true, force: true })
      tidy('vor')
      return copied
    },
    /** Hebt die Chats der gescheiterten Fassung `target` auf und setzt die Kopie aus `saved` ein. */
    restore(target, saved) {
      if (kindOf(saved) !== 'folder') throw Error(`${saved} fehlt`)
      copyChats(data, place('gescheitert', target))
      for (const name of CHATS) replace(join(saved, name), join(data, name))
      tidy('gescheitert')
    }
  }
}
