/** Was die Einstellungsschicht zuletzt herausgab (app-rahmen/118): Daran sieht sie, ob ein anderer etwas geändert hat. */
import type { SettingReading } from '../../shared/setting-definitions/read'

type Shown = Pick<SettingReading, 'value' | 'invalid'>

/** Merkt je Ablage und Einstellung, was die Schicht seit der letzten Meldung herausgab, gleich welcher Tür. */
export function createDelivered<Place>(placeId: (place: Place) => string) {
  const places = new Map<string, Map<string, string>>()
  const at = (place: Place) => places.get(placeId(place))
  const stateOf = ({ value, invalid }: Shown) => JSON.stringify([value, invalid === true])
  return {
    note(key: string, place: Place, reading: Shown): void {
      const states = at(place) ?? new Map<string, string>()
      places.set(placeId(place), states.set(key, stateOf(reading)))
    },
    /** Was hier zuletzt herausging, ist `now`. */
    holds: (key: string, place: Place, now: Shown): boolean => at(place)?.get(key) === stateOf(now),
    /** Hier ging zuletzt etwas anderes heraus als `now`. */
    differs: (key: string, place: Place, now: Shown): boolean =>
      at(place)?.has(key) === true && at(place)?.get(key) !== stateOf(now),
    keys: (place: Place): string[] => [...(at(place)?.keys() ?? [])],
    forget: (key: string, place: Place): void => void at(place)?.delete(key)
  }
}
