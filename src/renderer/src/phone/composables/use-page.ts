/** Was die Handyseite einmal für alle Ansichten bereitstellt: Maße des Bildschirms, Vorgaben und angehängte Bilder. */
import { provideImages } from './use-images'
import { provideStartDefaults } from './use-start-defaults'
import { useVisibleArea } from './use-visible-area'

export function providePage() {
  useVisibleArea()
  provideStartDefaults()
  return provideImages()
}
