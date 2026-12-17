import { describe, expect, it, vi } from 'vitest'
import { nextTick, ref, watch } from 'vue'
import { usePluginScopes } from '@src/renderer/src/composables/use-plugin-scopes'

/** Ein Renderer-Teil zur Probe: Seine Fabrik legt einen Beobachter an, sein Befehl zählt. */
function probePart(id: string, origin?: 'user') {
  const source = ref(0)
  const seen = vi.fn<(value: number) => void>()
  const ran = vi.fn<() => void>()
  const part = {
    plugin: origin ? { id, origin } : { id },
    commands: {
      open: () => {
        watch(source, seen)
        return ran
      }
    }
  }
  return { part, source, seen, ran }
}

describe('usePluginScopes: je Erweiterung ein Effekt-Bereich (erweiterungen/03)', () => {
  it('die Befehle laufen, solange die Erweiterung an ist', async () => {
    const probe = probePart('probe')
    const { commands } = usePluginScopes([probe.part])
    commands['open']?.()
    expect(probe.ran).toHaveBeenCalledOnce()
    probe.source.value = 1
    await nextTick()
    expect(probe.seen).toHaveBeenCalledOnce()
  })

  it('Abschalten gibt frei, was die Erweiterung angelegt hat, und nur das', async () => {
    const probe = probePart('probe')
    const other = probePart('other', 'user')
    const { commands, scopes } = usePluginScopes([probe.part, other.part])
    expect(Object.keys(commands)).toEqual(['open', 'other.open'])
    scopes.get('probe')?.stop()
    probe.source.value = 1
    other.source.value = 1
    await nextTick()
    commands['open']?.()
    commands['other.open']?.()
    expect(probe.seen).not.toHaveBeenCalled()
    expect(probe.ran).not.toHaveBeenCalled()
    expect(other.seen).toHaveBeenCalledOnce()
    expect(other.ran).toHaveBeenCalledOnce()
  })
})
