interface Overview {
  packages: { id: string; title?: string; stage: string; hold: string }[]
  questions: { id: string; text: string }[]
  summary: { status: string; headline: string; where: string[]; stuck: string[] }
  progress: { total: number; built: number; proven: number; delivered: number }
  warnings: string[]
}
/** Der ganze Stand aus der Laufdatei des Art-Directors und denen der Fachbereiche. */
export function overview(run: object, departments: object[], options?: { now?: number; git?: { behind?: number } }): Overview
export function readDepartment(entry: object, show: (branch: string, file: string) => string): object
export function toText(state: Overview): string
