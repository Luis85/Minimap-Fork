/** Die Sprache der CLI `minimap` aus ihrer Umgebung. Rein, ohne Node. */
import { systemLanguage, type Language } from '../i18n'

/** `de_DE.UTF-8` → `de-DE`; `C` und `POSIX` nennen keine Sprache. */
function localeOfVariable(value: string | undefined): string | undefined {
  const locale = value?.split(/[.:@]/)[0]?.replace('_', '-')
  return locale && locale !== 'C' && locale !== 'POSIX' ? locale : undefined
}

/**
 * Die Sprache der CLI: `MINIMAP_LANGUAGE` (Tests), sonst die Sprache des Systems aus `LC_ALL`, `LC_MESSAGES`,
 * `LANG` oder der Vorgabe von `Intl` (`systemLocale`), Deutsch nur, wenn sie Deutsch ist.
 */
export function cliLanguage(env: Readonly<Record<string, string | undefined>>, systemLocale: string): Language {
  const fixed = env['MINIMAP_LANGUAGE']
  if (fixed === 'de' || fixed === 'en') return fixed
  const locale = [env['LC_ALL'], env['LC_MESSAGES'], env['LANG']].map(localeOfVariable).find(Boolean)
  return systemLanguage([locale ?? systemLocale])
}
