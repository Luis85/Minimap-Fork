// Die Zone `renderer-plugins` (erweiterungen/03): Die Renderer-Teile der Kern-Erweiterungen bringen Komponenten und
// Composables mit und werden nur aus dem Rahmen (components/frame) importiert. Wie richtungen.test.ts: je Richtung
// ein Import in einem ausgedachten Baum mit der echten Konfiguration (`boundaryViolations` aus ./proben).
import { beforeAll, describe, expect, it } from 'vitest'
import { boundaryViolations, probe } from './proben'

const plugin = 'src/renderer/src/plugins/probe.ts'
const frame = 'src/renderer/src/components/frame/Probe.vue'

/** [Richtung, Datei, Ziel] */
const forbidden: [string, string, string][] = [
  ['Komponente außerhalb des Rahmens → Erweiterung', probe.vue, plugin],
  ['reines Modul → Erweiterung', probe.renderer, plugin],
  ['Store → Erweiterung', probe.store, plugin],
  ['Composable → Erweiterung', probe.composable, plugin],
  ['API-Zugang → Erweiterung', probe.rendererApi, plugin],
  ['Erweiterung → Rahmen', plugin, frame],
  ['Erweiterung → Hauptprozess', plugin, probe.environment],
  ['shared → Erweiterung', probe.shared, plugin]
]

const allowed: [string, string][] = [
  [frame, plugin],
  [plugin, probe.vue],
  [plugin, probe.composable],
  [plugin, probe.store],
  [plugin, probe.rendererApi],
  [plugin, probe.renderer],
  [plugin, probe.language],
  [plugin, probe.shared],
  [frame, probe.vue],
  [probe.vue, frame],
  [probe.rendererUnitTest, plugin]
]

describe('Zone der Erweiterungen in der Oberfläche (fallow, erweiterungen/03)', { timeout: 30_000 }, () => {
  let found: string[] = []

  beforeAll(() => {
    const imports: Record<string, string[]> = {}
    for (const [, from, to] of forbidden) imports[from] = [...(imports[from] ?? []), to]
    for (const [from, to] of allowed) imports[from] = [...(imports[from] ?? []), to]
    found = boundaryViolations(imports)
  })

  it.each(forbidden)('meldet %s', (_direction, from, to) => {
    expect(found).toContain(`${from} → ${to}`)
  })

  it('meldet nichts sonst: der Rahmen importiert die Teile, die Teile die Oberfläche', () => {
    expect(found).toEqual(forbidden.map(([, from, to]) => `${from} → ${to}`).sort())
  })
})
