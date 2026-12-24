/**
 * Für welche Ordner die Kontoauswahl eines Projekts gilt (mehrere-konten/18, D19): für den Ordner selbst, alles darin
 * und die Worktrees, die Minimap daneben anlegt (`<Ordner>.worktrees`), auch wenn einer davon als eigene Umgebung offen
 * ist. Gelten mehrere, lässt nur zu, was alle zulassen. Rein, damit Start und Oberfläche dasselbe sagen.
 */
import { containsPath, type PathPlatform } from '../path-containment'
import type { AccountDefaults } from '../provider-settings'

type Choice = NonNullable<AccountDefaults['folderAccounts']>
/** Alle gespeicherten Auswahlen mit ihrem Ordner. */
export type ProjectChoices = readonly (readonly [folder: string, choice: AccountDefaults['folderAccounts']])[]

const covers = (folder: string, path: string, platform: PathPlatform) =>
  containsPath(folder, path, platform) || containsPath(`${folder}.worktrees`, path, platform)

/** Die Konten, die an allen genannten Orten gelten; `undefined`: keine Auswahl, also alle. */
export function choiceAt(
  choices: ProjectChoices,
  paths: readonly string[],
  platform: PathPlatform
): Choice | undefined {
  return choices
    .filter(([folder]) => paths.some((path) => covers(folder, path, platform)))
    .map(([, choice]) => choice)
    .reduce<Choice | undefined>(
      (all, next) => (all && next ? all.filter((id) => next.includes(id)) : (next ?? all)),
      undefined
    )
}

/** Was andere Ordner für diesen vorgeben, ohne seine eigene Auswahl: Hier lässt es sich nicht ändern. */
export const inheritedChoice = (choices: ProjectChoices, root: string, platform: PathPlatform): Choice | undefined =>
  choiceAt(
    choices.filter(([folder]) => !(containsPath(folder, root, platform) && containsPath(root, folder, platform))),
    [root],
    platform
  )
