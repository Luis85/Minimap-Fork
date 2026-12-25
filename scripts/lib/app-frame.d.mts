/** Die einzelnen Dateien der Zonen; ein Eintrag mit `/` am Ende gilt in `neutralShared` für den ganzen Ordner. */
interface FrameClasses {
  frame: readonly string[]
  common: readonly string[]
  neutralShared: readonly string[]
}
type FrameLists = ReadonlyMap<string, readonly string[]>

export const FRAME_CONFIG: string
export function readFrameLists(): Map<string, string[]>
export function areaFilesOf(lists: FrameLists): string[]
export function frameZones(classes: FrameClasses, areaFiles: readonly string[]): { name: string; patterns: string[] }[]
export function frameConfig(): string
export function judgeFrameImports(
  found: readonly string[],
  lists: FrameLists
): { exit: 0 | 1; added: string[]; orphaned: { file: string; line: string }[]; message: string }
