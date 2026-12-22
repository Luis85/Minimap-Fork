/** Die nativen Sessions eines Ordners, wenn er ganz verschwindet (ADR 0045): beenden, dann ihren Verlauf vergessen. */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { NativeSnapshot } from '../../shared/sessions/native-session'
import type { NativeReply } from '../ports/native-agent-provider'
import type { NativeEntry } from './native-store'

/** Was das Löschen eines Ordners von einer Session im Register braucht. */
interface FolderItem {
  readonly entry: Pick<NativeEntry, 'environment' | 'cwd' | 'draft'>
  readonly snapshot: Pick<NativeSnapshot, 'phase'>
  running(): boolean
  stop(): Promise<void>
  close(): Promise<NativeReply<true>>
  dispose(): void
}

type Inside = (folder: string) => boolean

/** Ob im Entwurf etwas steht, das nur er hat: Geschriebenes, Zitiertes, Vorgemerktes oder ein Plan. */
const isWritten = ({ draft }: FolderItem['entry']): boolean =>
  !!draft && (draft.text.trim() !== '' || draft.quote.trim() !== '' || draft.items.length > 0 || !!draft.plan)

export function nativeFolderWork<T extends FolderItem>(
  registry: () => NativeReply<Map<SessionId, T>>,
  save: () => NativeReply<true>,
  changed: (root: AbsolutePath) => void,
  forgotten: (id: SessionId, item: T) => void
) {
  function itemsIn(inside: Inside): [SessionId, T][] {
    const all = registry()
    if ('reason' in all) return []
    return [...all.value].filter(([, { entry }]) => inside(entry.environment) || inside(entry.cwd))
  }
  /** Auch eine freie Session hält ihren Anbieter offen, und der steht im Ordner. */
  const open = (inside: Inside) =>
    itemsIn(inside).filter(([, item]) => item.running() || item.snapshot.phase !== 'ended')

  return {
    isOpen: (inside: Inside): boolean => open(inside).length > 0,
    /** Wie viele darin gerade arbeiten; eine freie zählt nicht. */
    runningIn: (inside: Inside): number => itemsIn(inside).filter(([, item]) => item.running()).length,
    /** Wie viele darin einen Entwurf halten; ein Register, das sich nicht lesen lässt, ist nie „keiner“. */
    draftsIn(inside: Inside): number | { reason: 'unreadable' } {
      if ('reason' in registry()) return { reason: 'unreadable' }
      return itemsIn(inside).filter(([, { entry }]) => isWritten(entry)).length
    },
    /** Schließt nur die freien; keine Arbeit hört auf. */
    async closeIdle(inside: Inside): Promise<void> {
      const idle = open(inside).filter(([, item]) => !item.running())
      await Promise.allSettled(idle.map(([, item]) => item.close()))
    },
    /** Hält Züge an und schließt die Verbindungen; der Verlauf bleibt. `false`: Eine Session ist noch offen. */
    async end(inside: Inside): Promise<boolean> {
      await Promise.allSettled(
        open(inside).map(async ([, item]) => {
          await item.stop()
          await item.close()
        })
      )
      return open(inside).length === 0
    },
    /** Entfernt sie mit einem Speichern aus dem Register; scheitert das, bleiben alle. */
    forget(inside: Inside): NativeReply<true> {
      const all = registry()
      if ('reason' in all) return all
      const gone = itemsIn(inside)
      if (gone.length === 0) return { value: true }
      for (const [id] of gone) all.value.delete(id)
      const saved = save()
      if ('reason' in saved) {
        for (const [id, item] of gone) all.value.set(id, item)
        return saved
      }
      for (const [id, item] of gone) {
        item.dispose()
        forgotten(id, item)
      }
      for (const root of new Set(gone.map(([, { entry }]) => entry.environment))) changed(root)
      return saved
    }
  }
}
