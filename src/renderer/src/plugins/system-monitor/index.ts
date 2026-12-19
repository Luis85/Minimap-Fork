/**
 * Renderer-Teil des Systemmonitors (erweiterungen/04): seine Seite, der Handler seines Befehls und die Abschnitte der
 * Seite als Liste seines Ribbon-Bereichs (systemmonitor/04).
 */
import { systemMonitorPlugin } from '../../../../shared/plugins/system-monitor'
// Klein und ohne Bibliothek: gleich geladen, so bekommt seine Überschrift den Fokus wie die der Einstellungen.
import SystemMonitorPage from '../../components/system-monitor/SystemMonitorPage.vue'
import SidebarMonitorOutline from '../../components/system-monitor/SidebarMonitorOutline.vue'
import { useSidebarActions } from '../../composables/use-sidebar-actions'
import { defineRendererPlugin } from '../define'

export const systemMonitorRenderer = defineRendererPlugin(systemMonitorPlugin, {
  pages: { monitor: { component: SystemMonitorPage } },
  sidebarLists: { monitor: SidebarMonitorOutline },
  commands: {
    // „Diagnose → Systemmonitor“ (systemmonitor/01): die Seite; die Anordnung bleibt dahinter behalten.
    'system-monitor': () => {
      const actions = useSidebarActions()
      return () => void actions.openPage('monitor')
    }
  }
})
