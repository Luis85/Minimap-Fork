export interface Package {
  nr: string
  name: string
  file: string
  branch: string
  titel: string
  status: string
  worker: string
  braucht: string[]
  commit: string
  pr: string
  frei: boolean
}
export interface Head {
  vorhaben: string
  repository: string
  /** Das Repository des Pull Requests; ein anderes, wenn der Head-Branch in einem Fork liegt. */
  target: string
  pr: string
  head: string
}
export declare const ACTIVE: string[]
export declare function isWorker(name: string): boolean
export declare function isCommit(text: string): boolean
export declare function isRepository(name: string): boolean
export declare function isBranch(name: string): boolean
export declare function clean(text: string): string
export declare function readHead(text: string): Map<string, string | string[]> | null
export declare function setHead(text: string, values: Record<string, string>): string
export declare function readState(
  nr: string | number,
  files: Map<string, string>
): { head: Head; packages: Package[]; findings: string[]; headOk: boolean }
export declare function describe(pack: Package, packages: Package[]): string
