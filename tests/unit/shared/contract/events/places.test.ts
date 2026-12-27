/** Welche Orte ein Ereignis nennt (agenten-zugriff/65, M2-71), aus dem Schema seiner Nutzlast. */
import { describe, expect, it } from 'vitest'
import { coreEvents, type CoreEvent } from '@src/shared/contract/events'
import { placesOf } from '@src/shared/contract/events/places'

const event = (name: string, payload: unknown, more: object = {}) =>
  ({ name, id: 'b1:1', at: 1, payload, ...more }) as unknown as CoreEvent

describe('placesOf', () => {
  it.each(coreEvents.map(({ name, example }) => [name, example] as const))(
    '%s: jedes Feld ist eingeordnet',
    (name, example) => {
      const places = placesOf(event(name, example))
      // Eine neue Marke gehört in `ROLES` (`places.ts`): ein Pfad als `folder` oder `entry`, sonst als `word`.
      expect(places).not.toBe('unclear')
      // Was wie ein Pfad aussieht, ist auch einer; Branches und Namen dürfen einen Schrägstrich haben.
      const fields = Object.entries(example).filter(([field]) =>
        ['environment', 'folder', 'ticket', 'canvas'].includes(field)
      )
      const named = places === 'unclear' ? [] : [...places.folders, ...places.entries]
      expect(named).toEqual(fields.map(([, value]) => value))
    }
  )

  it('ein fehlendes Feld nennt nichts, eine unbekannte Marke oder ein unbekannter Name bleibt unklar', () => {
    expect(placesOf(event('ticket.review-changed', { environment: '/a' }))).toEqual({ folders: ['/a'], entries: [] })
    expect(placesOf(event('gibt.es-nicht', {}))).toBe('unclear')
    expect(placesOf(event('files.changed', { folder: 'a' }))).toBe('unclear')
  })

  it('von einem eigenen Ereignis zählt die Herkunft', () => {
    const own = (environment: string | null) => event('ext.probe.fertig', {}, { origin: { version: 1, environment } })
    expect(placesOf(own('/a'))).toEqual({ folders: ['/a'], entries: [] })
    expect(placesOf(own(null))).toEqual({ folders: [], entries: [] })
  })
})
