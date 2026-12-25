/** Was die Handyseite einmal für alle Ansichten bereitstellt: Maße des Bildschirms, Vorgaben, Anhänge und zuletzt Gelesenes. */
import { provideImages } from './use-images'
import { provideSeen } from './use-seen'
import { provideStartDefaults } from './use-start-defaults'
import { useVisibleArea } from './use-visible-area'

export function providePage() {
  useVisibleArea()
  provideStartDefaults()
  const images = provideImages()
  const seen = provideSeen()
  return {
    /** Die Anhänge eines Eingabefelds, ohne Angabe alles. */
    forget(place?: string): void {
      images.forget(place)
      if (place === undefined) seen.forget()
    }
  }
}
