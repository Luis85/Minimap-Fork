/**
 * Wohin der Fokus geht, wenn die Ansicht wechselt: Eine geöffnete Ansicht nimmt ihn mit ihrer Überschrift auf
 * (`ViewHeader.vue`), der Weg zurück führt auf die Zeile, von der man kam. Gibt es sie nicht mehr, steht er auf der
 * Überschrift dessen, was dann da ist.
 */
import { inject, nextTick, provide, ref, watch, type InjectionKey, type Ref } from 'vue'

/** Die Kennung der Zeile, zu der es zurückgeht. */
const returnKey: InjectionKey<Ref<string | undefined>> = Symbol('returnRow')

/** Statt einer Zeile: der Knopf, der das Formular öffnete. */
export const createRow = 'create'

/** Ob der Fokus frei ist oder nur auf einer Überschrift wartet, auch der eines Blatts: Wer schon woanders ist, bleibt dort. */
function isWaiting(): boolean {
  const { activeElement: active } = document
  return !active || active === document.body || active.matches('h1, dialog h2')
}

/** Für `PhoneApp.vue`; die Rückgabe gehört hinter jeden Wechsel. `row`: die Kennung der Zeile, von der man kam. */
export function useViewFocus(panes: Readonly<Ref<HTMLElement | null>>): (row?: string) => Promise<void> {
  const wanted = ref<string>()
  provide(returnKey, wanted)
  return async (row) => {
    wanted.value = row
    await nextTick()
    if (document.activeElement && document.activeElement !== document.body) return
    panes.value?.querySelector<HTMLElement>('.view h1, :not(.detail) > .master h1')?.focus()
  }
}

/** Die Zeile, zu der es gerade zurückgeht: Eine gekürzte Liste zeigt sie dann. */
export const useReturnRow = (): string | undefined => inject(returnKey, undefined)?.value

/** Für Zeilen in gezeichnetem Text: `find` sucht in `root` die mit dieser Kennung. Wo man las, bleibt es stehen. */
export function useInnerFocus(
  root: Readonly<Ref<HTMLElement | null>>,
  find: (id: string) => HTMLElement | null | undefined
): void {
  const wanted = inject(returnKey)
  if (!wanted) return
  watch(
    [wanted, root],
    () => {
      const row = root.value && wanted.value !== undefined ? find(wanted.value) : undefined
      if (!row) return
      wanted.value = undefined
      if (isWaiting()) row.focus()
    },
    { flush: 'post' }
  )
}
/** Für eine Zeile, die eine Ansicht öffnet. Sie darf auch erst nach dem Wechsel erscheinen. */
export const useRowFocus = (row: Readonly<Ref<HTMLElement | null>>, id: () => string): void =>
  useInnerFocus(row, (wanted) => (wanted === id() ? row.value : undefined))
