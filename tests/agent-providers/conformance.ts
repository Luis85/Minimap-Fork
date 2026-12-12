import { assert, describe, expect, it, vi } from 'vitest'
import * as v from 'valibot'
import { createProviderRegistry } from '@src/main/providers'
import type { ProviderInstance } from '@src/main/ports/provider-instance'
import { absolutePath } from '@src/shared/brands'
import { instanceId, providerOffer } from '@src/shared/sessions/provider-offer'

type Direct = Extract<NonNullable<ProviderInstance['terminal']>, { strategy: 'direct' }>

/** Die Probe darf keinen Prozess starten. Auch launch liefert nur den Befehl für den PTY-Port. */
export function directConformance(
  name: string,
  create: (available: boolean) => ProviderInstance & { terminal: Direct }
) {
  function setup(available: boolean) {
    const instance = create(available)
    const terminal = instance.terminal
    vi.spyOn(terminal, 'launch')
    const registry = createProviderRegistry()
    expect(registry.register(instance)).toEqual({ value: true })
    const target = { instanceId: v.parse(instanceId, instance.instanceId), kind: 'terminal' } as const
    return { registry, target, terminal }
  }

  describe(name, () => {
    it('bietet den Direktstart unter derselben Identität ohne Auftrag an', async () => {
      const { registry, target, terminal } = setup(true)
      expect(registry.targets()).toEqual([target])
      const reply = v.parse(providerOffer, await registry.offer(target))
      expect(reply).toMatchObject({ value: { target, state: 'ready', actions: ['start'], options: { profiles: [] } } })
      expect(await registry.offer({ ...target, kind: 'native' })).toEqual({ reason: 'unknown-target' })
      expect(terminal.launch).not.toHaveBeenCalled()
    })

    it('bestätigt jedes gemeldete Modell mit seinen Aufwänden und sperrt fremde Werte', async () => {
      const { registry, target, terminal } = setup(true)
      const reply = await registry.offer(target)
      assert('value' in reply)
      for (const { id: model, efforts } of reply.value.options.models) {
        for (const options of [{ model }, ...efforts.map((effort) => ({ model, effort }))]) {
          expect(await registry.offer({ ...target, options })).toEqual(reply)
          expect(await terminal.launch(absolutePath('/projekt'), options)).toHaveProperty('value')
        }
        const options = { model, effort: 'fremd' }
        expect(await registry.offer({ ...target, options })).toEqual({ reason: 'invalid-options' })
        expect(await terminal.launch(absolutePath('/projekt'), options)).toHaveProperty('reason')
      }
      expect(await registry.offer({ ...target, options: { model: 'fremd' } })).toEqual({ reason: 'invalid-options' })
    })

    it('liefert für den Start nur einen PTY-Befehl ohne Attach-ID', async () => {
      const { terminal } = setup(true)
      const reply = await terminal.launch(absolutePath('/projekt'), {})
      expect(reply).toEqual({
        value: {
          file: expect.stringMatching(/\S/),
          args: expect.any(Array),
          env: expect.any(Object),
          startMarker: expect.toSatisfy((value: unknown) => value === null || typeof value === 'string')
        }
      })
    })

    it('meldet den Ausfall bei der Probe und beim Start ohne Erfolgsdaten', async () => {
      const { registry, target, terminal } = setup(false)
      expect(await registry.offer(target)).toEqual({ reason: 'unavailable' })
      expect(terminal.launch).not.toHaveBeenCalled()
      expect(await terminal.launch(absolutePath('/projekt'), {})).toEqual({ reason: 'unavailable' })
    })
  })
}
