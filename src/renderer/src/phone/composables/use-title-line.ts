/**
 * Ein Hinweis zur ganzen Seite in der zweiten Zeile der Titelleiste (remote-control/379): Der Rahmen gibt ihm dort immer
 * denselben Platz und weiß nicht, worum es geht; das sagt `use-top-line.ts`.
 */
import { inject, provide, type Component, type InjectionKey } from 'vue'

export interface TitleLine {
  /** Woran er zu erkennen ist, auch in Tests. */
  kind: string
  text: string
  icon: Component
  /** Es stimmt etwas nicht: in der Warnfarbe. */
  warns: boolean
}
interface TitleLines {
  /** `root`: im Kopf einer Liste. */
  lineOf(root: boolean): TitleLine | undefined
  /** Ein Tipp zeigt mehr. */
  open(line: TitleLine): void
}
const key: InjectionKey<TitleLines> = Symbol('title-line')

export const provideTitleLine = (lines: TitleLines): void => provide(key, lines)

/** Außerhalb der Handyseite gibt es dazu nichts zu sagen. */
export const useTitleLine = (): TitleLines | undefined => inject(key, undefined)
