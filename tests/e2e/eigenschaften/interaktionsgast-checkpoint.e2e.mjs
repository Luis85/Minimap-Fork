// Eigenschaft (agent-driven-interactions/09): Ein Interaktionsgast meldet Schritt, Formularwerte und Fokusanker
// über `minimap.saveState`; ein neuer Gast bekommt den Checkpoint mit dem SDK zurück (`restoreState`), der
// Fokusanker hat den Fokus. Eine hängende Seite (Endlosschleife) lässt sich ohne ihre Mithilfe beenden.
// Dazu eine Messung (keine Prüfung), die Größen- und Aktivitätsgrenzen begründet: Speicher je Gast, Dauer des
// Neuladens mit größtem Checkpoint und Dauer des Beendens einer hängenden Seite; sie steht im Bericht des Laufs.
import { resolve } from 'node:path'
import { expect, test, waitUntil } from '../support/harness.mjs'
import { host } from '../support/driver.mjs'

const PACKAGE = resolve(import.meta.dirname, '../../../fixtures/agent-driven-interactions/checkpoint-paket')
const state = { step: 'details', values: { name: 'Ada', ort: 'London' }, focus: 'ort' }
/** Der größte Checkpoint, den der Rahmen annimmt (`GUEST_CHECKPOINT_MAX`, 8 KiB): 64 Felder zu je 100 Zeichen. */
const largest = {
  step: 'gross',
  values: Object.fromEntries(Array.from({ length: 64 }, (_, index) => [`f${index}`, 'x'.repeat(100)]))
}
const ready = (instance) => host.interactions.run(instance, 'window.__ready')
/** Hält eine Messung im Bericht fest. */
const measured = (type, description) => {
  test.info().annotations.push({ type, description })
  console.log(`Messung ${type}: ${description}`)
}

test.describe('Eigenschaft › Interaktionsgast mit Checkpoint', () => {
  test.afterAll(async () => {
    for (const instance of ['cp-a', 'cp-b', 'cp-gross', 'cp-haengt', 'cp-leer']) await host.interactions.close(instance)
  })

  test('Ein neuer Gast bekommt Schritt, Formularwerte und Fokusanker zurück und meldet Eingaben', async () => {
    await host.interactions.restore('cp-b', state)
    expect(await host.interactions.open('cp-b', PACKAGE)).toHaveProperty('documentEpoch')
    expect(await ready('cp-b')).toBe('bereit')
    const shown = await host.interactions.run(
      'cp-b',
      `[document.getElementById('schritt').textContent, document.getElementById('name').value,
        document.getElementById('ort').value, document.activeElement && document.activeElement.id]`
    )
    expect(shown).toEqual(['details', 'Ada', 'London', 'ort'])
    const before = (await host.interactions.proposals()).length
    await host.interactions.run(
      'cp-b',
      `document.getElementById('name').value = 'Grace'; document.dispatchEvent(new Event('input')); true`
    )
    await waitUntil(async () => (await host.interactions.proposals()).length > before, { timeout: 10_000 })
    const [reported] = (await host.interactions.proposals()).slice(before)
    expect(reported).toEqual({
      instance: 'cp-b',
      proposal: {
        kind: 'checkpoint',
        state: { step: 'details', values: { name: 'Grace', ort: 'London' }, focus: 'ort' }
      }
    })
  })

  test('Eine hängende Seite endet ohne ihre Mithilfe', async () => {
    expect(await host.interactions.open('cp-haengt', PACKAGE)).toHaveProperty('documentEpoch')
    expect(await ready('cp-haengt')).toBe('bereit')
    await host.interactions.run('cp-haengt', 'setTimeout(() => { for (;;) {} }, 50); true')
    await new Promise((done) => setTimeout(done, 500))
    const took = await host.interactions.timedClose('cp-haengt')
    expect(await host.interactions.url('cp-haengt')).toBeUndefined()
    measured('beenden-haengend-ms', String(took))
  })

  test('Messung: Speicher je Gast und Neuladen mit dem größten Checkpoint', async () => {
    expect(await host.interactions.open('cp-leer', PACKAGE)).toHaveProperty('documentEpoch')
    expect(await ready('cp-leer')).toBe('bereit')
    const memory = await host.interactions.memory('cp-leer')
    measured('gast-speicher-kb', JSON.stringify(memory))
    await host.interactions.restore('cp-gross', largest)
    const started = Date.now()
    expect(await host.interactions.open('cp-gross', PACKAGE)).toHaveProperty('documentEpoch')
    expect(await ready('cp-gross')).toBe('bereit')
    measured('neuladen-gross-ms', String(Date.now() - started))
    expect(await host.interactions.run('cp-gross', `document.getElementById('schritt').textContent`)).toBe('gross')
    measured('checkpoint-gross-zeichen', String(JSON.stringify(largest).length))
  })
})
