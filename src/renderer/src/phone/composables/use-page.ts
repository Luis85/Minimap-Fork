/** Was die Handyseite einmal für alle Ansichten bereitstellt: Vorgaben, Anhänge und zuletzt Gelesenes. */
import { provideImages } from './use-images'
import { provideKnown } from './use-known'
import { provideRecent } from './use-recent'
import { provideSeen } from './use-seen'
import { provideStartDefaults } from './use-start-defaults'

export function providePage() {
  const defaults = provideStartDefaults()
  const images = provideImages()
  const seen = provideSeen()
  const known = provideKnown()
  const recent = provideRecent()
  return {
    defaults,
    /** Die gewählten Einträge aus Minimap je Eingabefeld. */
    mentions: images.mentions,
    /** Die Anhänge eines Eingabefelds, ohne Angabe alles. */
    forget(place?: string): void {
      images.forget(place)
      if (place !== undefined) return
      seen.forget()
      known.forget()
      recent.forget()
    }
  }
}
