<script setup lang="ts">
import { WebLinksAddon } from '@xterm/addon-web-links'
import { computed, onMounted, onUnmounted, useTemplateRef } from 'vue'
import { api } from '../../app/api'
import { useDomEvent } from '../../composables/use-dom-event'
import { m } from '../../composables/use-i18n'
import { useShellDrop } from '../../composables/use-shell-drop'
import { useShellStream } from '../../composables/use-shell-stream'
import { useXterm } from '../../composables/use-xterm'
import { holdsFocus, useTerminalFocus } from '../../composables/use-terminal-intent'
import { reportError } from '../../errors/report-error'
import { useDialogsStore } from '../../stores/dialogs'
import { useDragStore } from '../../stores/drag'
import { useEnvironmentStore } from '../../stores/environment'
import { useShellsStore } from '../../stores/shells'
import { useViewStore } from '../../stores/view'
import { useOverlaysStore } from '../../stores/overlays'
import { pasteStepOf } from '../../terminal/clipboard-paste'
import { terminalKeysFor, type TerminalAction } from '../../terminal/terminal-keys'
import { fitScheduler, terminalSizingFor } from '../../terminal/terminal-sizing'

/**
 * Das Terminal einer Shell (terminal/42): wie das einer Session zieht es
 * zwischen Kachel und Feld um und hat an beiden Orten dieselbe Größe; die
 * Kachel zeigt davon verkleinert die unteren Zeilen. Es startet die Shell
 * selbst (`shell.open`), sobald es seine Größe kennt, ohne Start-Schritte; bis
 * die erste Ausgabe kommt, steht dort kurz „Terminal wird verbunden“. Nach dem
 * Neuladen des Fensters öffnet es so die Shell, die weiterlief: Ihr Puffer kommt
 * als erste Ausgabe, bei einer beendeten danach ihr Ende (terminal/48).
 * Aufbau, Größe und Tasten wie beim Terminal einer Session (`useXterm`).
 */
const props = withDefaults(
  defineProps<{
    shellId: string
    /** In einem Feld, also bedienbar. */
    fullscreen: boolean
    sidebarActive?: boolean | undefined
    /** Wohin das Terminal gehört. Ohne Ziel bleibt es unsichtbar, wo es ist. */
    target?: HTMLElement | undefined
  }>(),
  // Ohne Angabe gilt die Tastatur des Hauptbereichs. Vue machte ein fehlendes Boolean sonst zu
  // `false`, und das Terminal bekäme nie die Tastatur.
  { sidebarActive: undefined }
)

const shells = useShellsStore()
const hasKeys = computed(() => props.sidebarActive ?? shells.hasKeys(props.shellId))
const view = useViewStore()
const dialogs = useDialogsStore()
const drag = useDragStore()
const environment = useEnvironmentStore()
const overlays = useOverlaysStore()
const host = useTemplateRef('host')
const shellId = props.shellId
const connection = crypto.randomUUID()
let unmounted = false
const currentMount = (): boolean => !unmounted && props.shellId === shellId

const { terminal, openLive, fit, bindKeys } = useXterm(host, {
  addons: () => [new WebLinksAddon((_event, url) => api.app.openExternal({ url }))],
  resized: () => fits.request(props.fullscreen)
})
/** Kopieren und Einfügen mit Strg unter Windows und Linux, wie im Terminal einer Session; F1 bleibt bei der Shell. */
const keys = terminalKeysFor(api.host, 'shell')
const sizing = terminalSizingFor(api.host)
const fits = fitScheduler(fit, sizing)
const focus = useTerminalFocus(
  [
    () => props.fullscreen,
    () => props.target,
    hasKeys,
    () => dialogs.open,
    () => drag.pickerOpen,
    () => overlays.top?.id,
    () => (props.sidebarActive === undefined ? view.activePane : undefined),
    () => props.shellId,
    () => shells.byId(props.shellId)?.state
  ],
  activate
)
const stream = useShellStream(
  { shellId, connection, terminal, current: currentMount, resizeIntervalMs: sizing.resizeIntervalMs },
  {
    shell: api.shell,
    entry: () => shells.byId(shellId),
    connected: (id) => shells.connected(id),
    exited: (exit) => shells.exited(shellId, exit),
    ended: (id, end) => shells.ended(id, end),
    opened: (id, result) => shells.opened(id, result),
    retitled: (title) => shells.retitled(props.shellId, title),
    hidden: () => document.visibilityState === 'hidden',
    frame: requestAnimationFrame,
    report: (error) => reportError('Shell öffnen', error)
  }
)
useDomEvent('document', 'visibilitychange', stream.visibilityChanged)
const { dragOverShell } = useShellDrop(() => props.target, {
  entry: () => shells.byId(props.shellId),
  system: api.host.id,
  root: () => environment.environment?.path,
  pathOfFile: (file) => api.pathOfFile(file),
  paste: (text) => terminal.paste(text),
  focus: () => {
    if (props.fullscreen && hasKeys.value) terminal.focus()
  },
  dragging: () => drag.dragging
})

/** Die Kopfzeile des Feldes, die Suche, ein Dialog oder das Fenster „Daneben“ hat die Tastatur und behält sie. */
function keysHeldElsewhere(): boolean {
  if (holdsFocus(props.target?.closest('.shell-pane'))) return true
  const kind = dialogs.open?.kind
  return kind === 'rename' || kind === 'rename-shell' || kind === 'app-search' || drag.pickerOpen
}

/** Die Tastatur nur im aktiven Feld. */
function activate(): void {
  if (unmounted || !terminal.element) return
  if (!props.fullscreen) return terminal.blur()
  fit()
  if (!hasKeys.value) return terminal.blur()
  if (!overlays.covered && !keysHeldElsewhere()) terminal.focus()
}

/** Strg+V, Strg+C mit Markierung, Umschalt+Enter und der Rechtsklick unter Windows und Linux, wie bei einer Session. */
async function perform(action: TerminalAction): Promise<void> {
  if (!currentMount()) return
  if (action.kind === 'send') return api.shell.write({ shellId, connection, data: action.data })
  if (action.kind === 'copy') {
    void api.clipboard.writeText(terminal.getSelection())
    return terminal.clearSelection()
  }
  if (action.kind === 'paste') await pasteFromClipboard()
}

async function pasteFromClipboard(): Promise<void> {
  if (!props.fullscreen || !hasKeys.value || overlays.covered || shells.byId(shellId)?.state !== 'open') return
  const stillWanted = focus.intent(true, terminal.element)
  const content = await api.clipboard.readPaste()
  if (!stillWanted()) return
  const step = pasteStepOf(content, undefined)
  if (step.kind === 'insert') terminal.paste(step.text)
}

onMounted(async () => {
  if (!(await focus.open(openLive))) return
  if (keys)
    bindKeys(
      keys,
      (action) => void perform(action),
      () => props.fullscreen
    )
  await stream.start()
})

onUnmounted(() => {
  unmounted = true
  stream.dispose()
  fits.dispose()
})
</script>

<template>
  <Teleport :to="target" :disabled="!target">
    <div
      class="pane shell-terminal terminal-surface"
      :class="{ preview: !fullscreen, 'drop-ready': dragOverShell }"
      :inert="!fullscreen"
    >
      <div ref="host" class="host terminal-host"></div>
      <p v-if="!shells.byId(shellId)?.connected" class="connecting" role="status">
        {{ m().environment.shell.connecting }}
      </p>
    </div>
  </Teleport>
</template>

<style scoped>
/* Lage, Abstand und Vorschau in der Kachel wie bei einer Session: `.terminal-surface` in styles/components.css. */
.connecting {
  position: absolute;
  top: 12px;
  left: 12px;
  margin: 0;
  color: var(--muted);
  font-size: var(--text-s);
  pointer-events: none;
}
</style>
