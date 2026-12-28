// Die nativen Chats, wie sie im Profil der Testapp stehen: die große Datei mit dem neuen Ende aus der kleinen daneben
// (remote-control/313, `src/main/adapters/app-data/native-history-tail.ts`). Wer nur die große liest, verpasst die letzten Minuten.
import { readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { e2eRoot } from './harness.mjs'

const NAMES = ['native-sessions.json', 'native-sessions-tail.json']
/** `account`: das Kürzel des Ersatzkontos vor dem Dateinamen, etwa `mail-` (tests/e2e/build/main.ts). */
const paths = (account) => NAMES.map((name) => join(e2eRoot, 'profile', account + name))
const missing = (error) => {
  if (error.code === 'ENOENT') return '{"entries":[]}'
  throw error
}
const idOf = ({ conversation }) => conversation.snapshot.sessionId

/** Alle Einträge mit ihrem ganzen Verlauf; ohne die große Datei scheitert der Aufruf wie bisher. */
export async function nativeChats(account = '') {
  const [whole, tail] = paths(account)
  const { entries } = JSON.parse(await readFile(whole, 'utf8'))
  const ends = JSON.parse(await readFile(tail, 'utf8').catch(missing)).entries
  const newer = new Map(ends.map((end) => [idOf(end.entry), end]))
  const joined = ({ from, entry }, before = []) => ({
    ...entry,
    conversation: { ...entry.conversation, history: [...before.slice(0, from), ...entry.conversation.history] }
  })
  const known = entries.map((entry) => {
    const end = newer.get(idOf(entry))
    newer.delete(idOf(entry))
    return end ? joined(end, entry.conversation.history) : entry
  })
  return [...known, ...[...newer.values()].map((end) => joined(end))]
}

export async function removeNativeChats(account = '') {
  for (const path of paths(account)) await rm(path, { force: true })
}
