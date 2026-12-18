/**
 * Das Kontextmenü an den Zeilen einer Seitenleiste (Studio: Prototypen und
 * Designsysteme). `useRowMenuEvents` gehört in die Zeile: Klick und Enter
 * öffnen, ⋯, Rechtsklick und Umschalt+F10 melden die Stelle des Menüs.
 * `useAnchoredMenu` gehört in die Liste: welches Menü offen ist, wo, und
 * wohin der Fokus beim Schließen zurückgeht.
 */
import { computed, ref, type ComputedRef, type Ref } from 'vue'
import { focusMenuOpener } from './use-menu-focus'

/** Was eine Zeile mit Menü meldet: `open` beim Öffnen, `menu` mit der Stelle des Menüs; `opener` bekommt danach den Fokus zurück. */
interface RowMenuEmit {
  (event: 'open'): void
  (event: 'menu', x: number, y: number, opener: HTMLElement): void
}

/** Die Ereignisse einer Zeile mit Menü, gemeldet über ihr `emit`. */
export function useRowMenuEvents(emit: RowMenuEmit): {
  menuAt: (event: MouseEvent) => void
  menuFromButton: (event: MouseEvent) => void
  keydown: (event: KeyboardEvent) => void
} {
  const menu = (x: number, y: number, opener: HTMLElement): void => emit('menu', x, y, opener)

  function menuAt(event: MouseEvent): void {
    menu(event.clientX, event.clientY, event.currentTarget as HTMLElement)
  }

  function menuFromButton(event: MouseEvent): void {
    const button = event.currentTarget as HTMLElement
    const box = button.getBoundingClientRect()
    menu(box.left, box.bottom + 4, button)
  }

  function keydown(event: KeyboardEvent): void {
    const item = event.currentTarget as HTMLElement
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      emit('open')
    } else if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
      event.preventDefault()
      const box = item.getBoundingClientRect()
      menu(box.left + 24, box.bottom, item)
    }
  }

  return { menuAt, menuFromButton, keydown }
}

/** Ein offenes Menü: `target` ist die Zeile, `null` das Menü am Plus; `id` erneuert das Menü bei jedem Öffnen. */
interface AnchoredMenu {
  id: number
  target: string | null
  x: number
  y: number
}

/**
 * Das eine Kontextmenü einer Liste: öffnen an einer Stelle oder unter einem
 * Knopf, schließen mit Fokus zurück; `menuRow` ist die Zeile aus `rows`, an
 * der es offen ist.
 */
export function useAnchoredMenu<Row extends { id: string }>(
  rows: () => readonly Row[]
): {
  menu: Ref<AnchoredMenu | undefined>
  menuRow: ComputedRef<Row | undefined>
  showMenu: (target: string | null, x: number, y: number, opener: HTMLElement) => void
  showMenuBelow: (target: string | null, button: HTMLElement) => void
  closeMenu: (restoreFocus: boolean) => void
} {
  const menu = ref<AnchoredMenu>()
  let menuCount = 0
  let menuOpener: HTMLElement | undefined

  function showMenu(target: string | null, x: number, y: number, opener: HTMLElement): void {
    menuOpener = opener
    menu.value = { id: ++menuCount, target, x, y }
  }

  function showMenuBelow(target: string | null, button: HTMLElement): void {
    const box = button.getBoundingClientRect()
    showMenu(target, box.left, box.bottom + 4, button)
  }

  function closeMenu(restoreFocus: boolean): void {
    menu.value = undefined
    if (restoreFocus) focusMenuOpener(() => menuOpener)
  }

  const menuRow = computed(() => rows().find(({ id }) => id === menu.value?.target))

  return { menu, menuRow, showMenu, showMenuBelow, closeMenu }
}
