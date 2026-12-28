/**
 * Das Theme von Remote Control für Nuxt UI (A5): welche Farbe welche Rolle hat und was jede Komponente von selbst
 * mitbringt. Die Farbwerte stehen in `theme.css`, die Regeln dazu in `../../specs/zielbild/styleguide.md`.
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

/** Fingerbreite Ziele (44 px), Text in Feldern ab 16 px, runde Knöpfe wie in der heutigen Handyseite. */
export const themeComponents = {
  button: {
    slots: { base: 'rounded-xl font-semibold justify-center min-h-11 touch-manipulation' },
    variants: { size: { md: { base: 'px-4 text-[length:var(--phone-text)]', leadingIcon: 'size-5', trailingIcon: 'size-5' } } },
    compoundVariants: [
      { size: 'md', square: true, class: 'p-0 size-11' },
      { size: 'sm', square: true, class: 'p-0 size-11' }
    ]
  },
  input: { slots: { root: 'w-full', base: 'min-h-11 text-base rounded-lg' }, defaultVariants: { size: 'lg' } },
  textarea: { slots: { root: 'w-full', base: 'text-base rounded-lg' }, defaultVariants: { size: 'lg' } },
  select: { slots: { item: 'min-h-11 text-base', base: 'w-full min-h-11 text-base rounded-lg' }, defaultVariants: { size: 'lg' } },
  tabs: { slots: { trigger: 'min-h-11 px-2 text-[length:var(--phone-text)]', root: 'gap-0' } },
  badge: { slots: { base: 'font-semibold' }, defaultVariants: { variant: 'subtle' } },
  alert: {
    slots: {
      root: 'rounded-lg p-3',
      title: 'text-[length:var(--phone-text)]',
      description: 'text-[length:var(--phone-text)] opacity-100'
    }
  },
  empty: { slots: { root: 'p-6', title: 'text-lg', description: 'text-[length:var(--phone-text)]' } },
  formField: { slots: { label: 'text-[length:var(--phone-text)] font-semibold', help: 'text-sm', error: 'text-sm' } },
  switch: { slots: { root: 'min-h-11 items-center', label: 'text-[length:var(--phone-text)]' } },
  checkbox: { slots: { root: 'min-h-11 items-center', label: 'text-[length:var(--phone-text)]' }, defaultVariants: { size: 'lg' } },
  radioGroup: { slots: { label: 'text-[length:var(--phone-text)]' }, defaultVariants: { size: 'lg' } },
  dropdownMenu: { slots: { item: 'min-h-11 items-center text-[length:var(--phone-text)]', content: 'min-w-56' } },
  drawer: { slots: { content: 'max-h-[88%]', title: 'text-lg', description: 'text-[length:var(--phone-text)]' } }
}
