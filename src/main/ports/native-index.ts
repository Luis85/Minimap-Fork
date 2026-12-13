import type { AbsolutePath, EntryPath } from '../../shared/brands'
export interface IndexFile {
  entry: EntryPath
  staged: boolean
  added: boolean
  deleted: boolean
}
export interface NativeIndex {
  clean(cwd: AbsolutePath, entry: EntryPath, raw: string): Promise<string | undefined>
  list(cwd: AbsolutePath): Promise<{ files: IndexFile[]; partial: boolean } | undefined>
  // null: nicht vorhanden, undefined: nicht sicher lesbar
  read(cwd: AbsolutePath, entry: EntryPath, side: 'head' | 'index'): Promise<string | null | undefined>
  apply(cwd: AbsolutePath, entry: EntryPath, before: string | null, after: string | null): Promise<boolean>
}
