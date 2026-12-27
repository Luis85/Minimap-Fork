/** Der belegte Kontext in Worten, gleich im Knopf und im Blatt (remote-control/241). */
import type { RemoteContext } from '../../../../shared/remote'
import { fractionPercent } from '../../util/format'

interface Words {
  about: { about: (percent: string) => string; levels: Record<2 | 3, string> }
  states: Record<'estimated' | 'last-known', string>
}

/** `short` steht im Knopf, `spoken` im Blatt und beim Vorlesen; `notes` sagen, was die Zahl allein nicht sagt. */
export function contextWords({ fraction, estimated, current, level }: RemoteContext, { about, states }: Words) {
  const percent = fractionPercent(fraction) ?? ''
  return {
    short: estimated ? `≈\u00a0${percent}` : percent,
    spoken: estimated ? about.about(percent) : percent,
    notes: [
      estimated && states.estimated,
      !current && states['last-known'],
      level > 1 && about.levels[level === 3 ? 3 : 2]
    ].filter((note) => note !== false && note !== undefined)
  }
}
