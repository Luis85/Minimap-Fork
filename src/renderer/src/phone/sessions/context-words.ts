/** Der belegte Kontext in Worten, gleich im Blatt und beim Vorlesen am Knopf (remote-control/241, 273). */
import type { RemoteContext } from '../../../../shared/remote'
import { fractionPercent } from '../../util/format'

interface Words {
  about: { about: (percent: string) => string; levels: Record<2 | 3, string> }
  states: Record<'estimated' | 'last-known', string>
}

/** `spoken` nennt den Wert, `notes` sagen, was die Zahl allein nicht sagt. */
export function contextWords({ fraction, estimated, current, level }: RemoteContext, { about, states }: Words) {
  const percent = fractionPercent(fraction) ?? ''
  return {
    spoken: estimated ? about.about(percent) : percent,
    notes: [
      estimated && states.estimated,
      !current && states['last-known'],
      level > 1 && about.levels[level === 3 ? 3 : 2]
    ].filter((note) => note !== false && note !== undefined)
  }
}
