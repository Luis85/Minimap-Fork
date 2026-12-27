/**
 * Der Tausch zwischen Frage und Zugriff (agenten-zugriff/65, M2-68): eine Umgebung über dem Datenordner, in der ein
 * gewöhnlicher Ordner gegen einen Verweis in den Datenordner getauscht wird, und eine Regel, die dabei mitspielt.
 */
import { mkdir, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { viewOf } from '../../src/main/data-folder/view'
import type { DataFolder } from '../../src/main/ports/data-folder'
import { dataFolderWorld, linkTo, SECRET_NAME, SECRET_TEXT, type DataFolderWorld } from './data-folder-world'

export const SWAPPED_FILE = 'a.md'
/** Der Ordner der Umgebung, den der Tausch durch einen Verweis in den Datenordner ersetzt. */
export const SWAPPED_FOLDER = 'weg'

/** `weg/` in der Umgebung hat dieselben Namen wie `ablage/weg/` im Datenordner, nur mit anderem Inhalt. */
export async function swappableWorld(beside: Readonly<Record<string, string>> = {}): Promise<DataFolderWorld> {
  const world = await dataFolderWorld(
    'above',
    {
      [`ziel/${SWAPPED_FILE}`]: SECRET_TEXT,
      'ziel/unten/tief.md': SECRET_TEXT,
      [`ziel/unten/${SECRET_NAME}`]: SECRET_TEXT
    },
    {
      beside: {
        ...beside,
        [`${SWAPPED_FOLDER}/${SWAPPED_FILE}`]: 'offen',
        [`${SWAPPED_FOLDER}/unten/tief.md`]: 'offen'
      }
    }
  )
  await mkdir(join(world.data, 'ziel', 'leer'))
  await mkdir(join(world.environment, SWAPPED_FOLDER, 'leer'))
  return world
}

/** Tauscht `weg/` hin und zurück; jeder Aufruf wechselt. */
export function swapper({ environment, data }: DataFolderWorld) {
  const [path, aside, link] = [SWAPPED_FOLDER, 'beiseite', 'verweis'].map((name) => join(environment, name)) as [
    string,
    string,
    string
  ]
  let swapped = false
  return async (): Promise<void> => {
    if (swapped) {
      await rm(path)
      await rename(aside, path)
    } else {
      await linkTo(join(data, 'ziel'), link)
      await rename(path, aside)
      await rename(link, path)
    }
    swapped = !swapped
  }
}

/** Die Regel der Welt; unmittelbar nach ihrer Antwort Nummer `turn` tauscht sie. `asked`: wie oft gefragt wurde. */
export function swappingRule(world: DataFolderWorld, turn: number): { rule: DataFolder; asked(): number } {
  const swap = swapper(world)
  let asked = 0
  const rule: DataFolder = {
    ...world.rule,
    async closed(...args) {
      const answer = await world.rule.closed(...args)
      if (++asked === turn) await swap()
      return answer
    },
    view: (files, caller) => viewOf(files, rule, caller)
  }
  return { rule, asked: () => asked }
}
