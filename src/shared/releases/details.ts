/**
 * Was die Seite eines Releases an Name, Zieldatum und Status ändert (D4, D8, D13): welche Eingaben gelten, was von
 * ihnen nach einem neuen Stand der Datei bleibt und welche Änderung daraus wird. Rein.
 */
import type { ReleaseChange, ReleaseFile } from './change'
import { isOpenRelease, type Release, type ReleaseStatus } from './model'

/** Die Eingaben, die vom gelesenen Stand abweichen; ein leeres Feld ist `''`. */
export interface ReleaseEdit {
  readonly name?: string
  readonly plannedReleaseDate?: string
  readonly status?: ReleaseStatus
}

/** Eine Änderung nur an Name, Zieldatum und Status. */
export interface DetailChange extends ReleaseChange {
  readonly fields: Pick<ReleaseChange['fields'], 'name' | 'plannedReleaseDate' | 'status'>
}

/**
 * Die Status, die es auf der Seite zur Wahl gibt. „Veröffentlicht“ setzt nur „Veröffentlichen …“ (D9); ein abgesagtes
 * Release geht zurück auf geplant (D13), ein veröffentlichtes ist fest.
 */
export function statusChoices({ status }: Pick<Release, 'status'>): readonly ReleaseStatus[] {
  if (status === 'released') return []
  return status === 'cancelled' ? ['planned', 'cancelled'] : ['planned', 'in-progress', 'cancelled']
}

/** Die Eingaben samt `step`; eine, die wieder zeichengenau wie gelesen dasteht, fällt weg. */
export function withEdit(edit: ReleaseEdit, step: ReleaseEdit, release: Release): ReleaseEdit {
  const { name, plannedReleaseDate, status } = { ...edit, ...step }
  return {
    ...(name !== undefined && name !== (release.name ?? '') && { name }),
    ...(plannedReleaseDate !== undefined &&
      plannedReleaseDate !== (release.plannedReleaseDate ?? '') && { plannedReleaseDate }),
    ...(status !== undefined && status !== release.status && { status })
  }
}

/** Was von den Eingaben gegen einen neuen Stand gilt: Was er schon enthält oder nicht mehr erlaubt, fällt weg (D8). */
export function settledEdit({ name, plannedReleaseDate, status }: ReleaseEdit, release: Release): ReleaseEdit {
  const open = isOpenRelease(release)
  return withEdit(
    {},
    {
      ...(open && name !== undefined && { name: name.trim() }),
      ...(open && plannedReleaseDate !== undefined && { plannedReleaseDate }),
      ...(status && statusChoices(release).includes(status) && { status })
    },
    release
  )
}

/** Die Änderung an der Datei mit genau den abweichenden Feldern; ohne eines `undefined`. */
export function detailChange({ fileName, hash, read }: ReleaseFile, edit: ReleaseEdit): DetailChange | undefined {
  if (hash === null || read.state === 'invalid') return undefined
  const { name, plannedReleaseDate, status } = settledEdit(edit, read.release)
  const fields = {
    ...(name !== undefined && { name: name || null }),
    ...(plannedReleaseDate !== undefined && { plannedReleaseDate: plannedReleaseDate || null }),
    ...(status && { status })
  }
  return Object.keys(fields).length ? { fileName, hash, fields } : undefined
}
