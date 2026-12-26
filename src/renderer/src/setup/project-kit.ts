/**
 * Was „Projekt einrichten“ zum Projekt-Kit zeigt (geteilte-domaene/11), ohne Vue: der Zustand als Wort, welche Knöpfe es
 * gibt und wie der Diff davor heißt.
 */
import type { Messages } from '../../../shared/i18n'
import type { KitAction, KitStatus } from '../../../shared/project-kit/install'
import { needsReplace } from '../../../shared/project-kit/install'
import { KIT_FILE } from '../../../shared/project-kit/head'

type Texts = Messages['setup']['kit']

/** Der Zustand als Wort, dazu warum die Datei abweicht und welche Fassung sie nennt. */
export function kitWords({ state, deviation, installed }: KitStatus, texts: Texts): string {
  const words = [texts.states[state]]
  if (deviation) words.push(texts.deviations[deviation])
  if (installed !== null) words.push(texts.version(installed))
  return words.join(' · ')
}

/** Wie „Schreiben“ in diesem Zustand heißt. */
export const writeWord = (status: KitStatus): 'setUp' | 'update' | 'replace' =>
  needsReplace(status, 'write') ? 'replace' : status.state === 'missing' ? 'setUp' : 'update'

/** Titel und Knopf des Diffs. „Ersetzen“ und „Entfernen“ sind als gefährliche Aktion gestaltet. */
export function kitDialog(status: KitStatus, action: KitAction, texts: Texts) {
  const word = action === 'remove' ? 'remove' : writeWord(status)
  return {
    title: texts.titles[word](KIT_FILE),
    confirm: texts.confirm[word],
    danger: word === 'remove' || word === 'replace'
  }
}

/** Ein Grund des Tors als Wort; den der Startseite kennt nur das Fenster. */
export const kitReason = (reason: string, words: Messages['agentReasons']): string =>
  Object.hasOwn(words, reason) ? words[reason as keyof typeof words] : words['operation-failed']
