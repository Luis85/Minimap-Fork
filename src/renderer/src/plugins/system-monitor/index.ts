/**
 * Renderer-Teil des Systemmonitors (erweiterungen/04): seine Seite. Sein Befehl öffnet sie über `opens` in den Daten
 * (erweiterungen/19); den Handler baut der Rahmen.
 */
import { systemMonitorPlugin } from '../../../../shared/plugins/system-monitor'
// Klein und ohne Bibliothek: gleich geladen, so bekommt seine Überschrift den Fokus wie die der Einstellungen.
import SystemMonitorPage from '../../components/system-monitor/SystemMonitorPage.vue'
import { defineRendererPlugin } from '../define'

export const systemMonitorRenderer = defineRendererPlugin(systemMonitorPlugin, {
  pages: { monitor: { component: SystemMonitorPage } }
})
