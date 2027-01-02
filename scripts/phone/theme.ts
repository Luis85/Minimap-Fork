/**
 * Das Theme der Handyseite für Nuxt UI (remote-control/132): welche Farbe welche Rolle hat und was jede Komponente von
 * selbst mitbringt. Die Farbwerte stehen in `src/renderer/src/phone/theme/theme.css`.
 */

/** Rolle in Nuxt UI → Farbreihe aus `theme.css`. */
export const themeColors = {
  primary: 'sky-minimap',
  neutral: 'slate-minimap',
  warning: 'amber-minimap',
  success: 'green-minimap',
  info: 'blue-minimap',
  error: 'red-minimap'
}

/** Fingerbreite Ziele (44 px) und runde Knöpfe; die übrigen Komponenten kommen mit den Ansichten, die sie benutzen. */
export const themeComponents = {
  button: {
    slots: { base: 'rounded-full font-semibold justify-center min-h-11 touch-manipulation' },
    variants: { size: { md: { base: 'px-4 text-[15px]', leadingIcon: 'size-5', trailingIcon: 'size-5' } } },
    compoundVariants: [
      { size: 'md', square: true, class: 'p-0 size-11' },
      { size: 'sm', square: true, class: 'p-0 size-11' }
    ]
  },
  dropdownMenu: {
    slots: { content: 'min-w-52', item: 'min-h-11 items-center text-[15px]', itemLeadingIcon: 'size-5' }
  },
  badge: { slots: { base: 'font-semibold' }, defaultVariants: { variant: 'subtle' } },
  empty: { slots: { root: 'p-6', title: 'text-lg', description: 'text-[15px]' } }
}
