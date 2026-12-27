import type { AbsolutePath } from '../../shared/brands'
import type { PersonalTarget, PrResult } from '../../shared/pull-requests'

export interface PersonalGit {
  /** Parallele Fenster teilen die laufende Einrichtung derselben persönlichen Arbeitskopie. */
  once(project: string, operation: () => Promise<PrResult<PersonalTarget>>): Promise<PrResult<PersonalTarget>>
  username(): Promise<string>
  /**
   * Die persönliche Arbeitskopie; fehlt sie, entsteht sie. Vor der Anlage fragt der Adapter `permitted` und prüft
   * auf Wunsch jede direkte Akte des vorgesehenen Commits (`name` einschließlich `.md`). Eine Ablehnung ändert nichts.
   */
  checkout(
    root: AbsolutePath,
    username: string,
    permitted?: () => Promise<PrResult<true>>,
    checkRecord?: (name: string, text: string) => PrResult<true>
  ): Promise<PrResult<AbsolutePath>>
  advance(
    folder: AbsolutePath,
    branch: string,
    draft: string | undefined,
    permitted: () => boolean
  ): Promise<PrResult<PersonalTarget['sync']>>
}
