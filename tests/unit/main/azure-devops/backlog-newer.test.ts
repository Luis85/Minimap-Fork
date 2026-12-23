/** Was sich ändert, während ein Abruf liest oder fragt, gewinnt (azure-devops/04): ein Pull und der Stand im Dienst. */
import { describe, expect, it } from 'vitest'
import { complete, itemOf, root, setUp, type Setting } from './backlog.testutil'

const closed = { state: 'Closed' }

/** Beide abgerufen; die Dateien haben die Revision 1. */
async function fetched(): Promise<Setting> {
  const setting = await setUp()
  await setting.fetch()
  return setting
}

describe('Ein Pull während des Lesens', () => {
  /** Die Datei, wie sie ein anderer Rechner zu einem neueren Stand geschrieben hat. */
  async function pulled(id: number, revision: number): Promise<string> {
    const other = await setUp([itemOf(id, { revision, title: 'Aus dem Pull' })])
    await other.fetch()
    return other.text(id)
  }

  it('ein neuerer Stand in der Datei bleibt und ist genannt; ein älterer wird ersetzt', async () => {
    const setting = await fetched()
    const [newer, older] = [await pulled(1, 5), await pulled(2, 2)]
    setting.service.items = [1, 2].map((id) => itemOf(id, { revision: 3, title: 'Gelesen' }))
    const answer = setting.azure.workItems.getMockImplementation()
    setting.azure.workItems.mockImplementationOnce(async (...args) => {
      await setting.put(1, newer)
      await setting.put(2, older)
      return answer?.(...args) ?? { reason: 'unavailable' }
    })
    expect(await setting.fetch()).toEqual({ value: { incomplete: true, kept: [{ file: '1.md', why: 'changed' }] } })
    expect(setting.text(1)).toBe(newer)
    expect(setting.text(2)).toContain('# Gelesen')
    expect(setting.ask).not.toHaveBeenCalled()
  })

  it('auch entfernt wird nur, was die Datei nicht schon neuer kennt', async () => {
    const setting = await fetched()
    const newer = await pulled(2, 5)
    setting.service.items = [itemOf(1), itemOf(2, { revision: 3, ...closed })]
    const answer = setting.azure.workItemStandings.getMockImplementation()
    setting.azure.workItemStandings.mockImplementationOnce(async (...args) => {
      await setting.put(2, newer)
      return answer?.(...args) ?? { reason: 'unavailable' }
    })
    expect(await setting.fetch()).toEqual({ value: { incomplete: true, kept: [{ file: '2.md', why: 'changed' }] } })
    expect(setting.text(2)).toBe(newer)
  })
})
