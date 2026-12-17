<script setup lang="ts">
import { WebLinksAddon } from '@xterm/addon-web-links'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import type { TerminalData } from '../../../../shared/terminal'
import { pathPlatformFor } from '../../../../shared/path-containment'
import { api } from '../../app/api'
import { m } from '../../composables/use-i18n'
import { useTerminalsStore } from '../../stores/terminals'
import { useDialogsStore } from '../../stores/dialogs'
import { useDragStore } from '../../stores/drag'
import { useEntryMenuStore } from '../../stores/entry-menu'
import { useEnvironmentStore } from '../../stores/environment'
import { useViewStore } from '../../stores/view'
import { useOverlaysStore } from '../../stores/overlays'
import { useOpenFile } from '../../composables/use-open-file'
import { useSessionAttach } from '../../composables/use-session-attach'
import { isShown } from '../../sessions/start-steps'
import { useSessionInput } from '../../composables/use-session-input'
import { useSessionTerminalFit } from '../../composables/use-session-terminal-fit'
import { useSessionFocus } from '../../composables/use-session-focus'
import { useTerminalDrop } from '../../composables/use-terminal-drop'
import { useSessionLinks } from '../../composables/use-session-links'
import { useXterm } from '../../composables/use-xterm'
import { terminalKeysFor } from '../../terminal/terminal-keys'
import { terminalSizingFor } from '../../terminal/terminal-sizing'
import TerminalLinkLayer from './TerminalLinkLayer.vue'
import TerminalLostBanner from './TerminalLostBanner.vue'
import TerminalPasteNotice from './TerminalPasteNotice.vue'
import SessionReconnect from '../sessions/SessionReconnect.vue'

/**
 * Das Terminal einer Session. Dasselbe Terminal zieht zwischen Kachel und
 * Vollbild um und hat an beiden Orten dieselbe, volle Größe. Die Kachel zeigt
 * davon verkleinert die unteren Zeilen und lässt nur zusehen.
 */
const props = withDefaults(
  defineProps<{
    sessionId: TerminalData['sessionId']
    /** Im Vollbild, also bedienbar. */
    fullscreen: boolean
    sidebarActive?: boolean | undefined
    /** Wohin das Terminal gehört. Ohne Ziel bleibt es unsichtbar, wo es ist. */
    target?: HTMLElement | undefined
  }>(),
  // Ohne Angabe gilt die Tastatur des Hauptbereichs. Vue machte ein fehlendes Boolean sonst zu
  // `false`, und das Terminal bekäme nie die Tastatur.
  { sidebarActive: undefined }
)
const store = useTerminalsStore()
const overlays = useOverlaysStore()
const environment = useEnvironmentStore()
const host = ref<HTMLElement>()

const links = useSessionLinks(
  {
    buffer: () => terminal.buffer.active,
    fullscreen: () => props.fullscreen,
    root: () => environment.environment?.path,
    cwd: () => store.known(props.sessionId)?.cwd,
    platform: pathPlatformFor(api.host.id)
  },
  {
    existing: (entries) => api.explorer.existingFiles(entries),
    open: useOpenFile(),
    // Erst wenn der Dialog weg ist: Solange er modal offen ist, nimmt das Terminal keinen Fokus an.
    answered: () => void focus.afterMove()
  }
)
const { linkTip, linkQuestion, answerLink } = links

const { terminal, openLive, fit, bindKeys } = useXterm(host, {
  options: {
    // Claude Code nutzt die Maus selbst. Mit Option lässt sich trotzdem markieren.
    macOptionClickForcesSelection: true,
    linkHandler: links.linkHandler
  },
  addons: () => [new WebLinksAddon(links.openLink)],
  resized: () => resized()
})
/** Eigene Tasten für Einfügen, Kopieren und Umschalt+Enter. Nur unter Windows. */
const keys = terminalKeysFor(api.host)
/** Wie das Terminal seine Größe an die PTY gibt (`terminal-sizing.ts`). */
const sizing = terminalSizingFor(api.host)

const shown = computed(() => isShown(store.builds.get(props.sessionId)))
const session = useSessionAttach(
  {
    ...{ sessionId: props.sessionId, terminal, sizing, fit, shown: () => shown.value, host: () => host.value },
    stateChanged: () => sessionInput.syncInsertable(),
    intent: () => focus.intent(true),
    covered: () => overlays.covered
  },
  { store, terminal: api.terminal }
)
const { attachState, connectionLost, endedWith, current } = session
const focus = useSessionFocus(
  {
    ...{ sessionId: () => props.sessionId, fullscreen: () => props.fullscreen, target: () => props.target },
    ...{ sidebarActive: () => props.sidebarActive, current, ended: () => attachState.value === 'ended' },
    ...{ terminal, fit }
  },
  { dialogs: useDialogsStore(), drag: useDragStore(), overlays, mainView: useViewStore() }
)
const { hasKeys } = focus
const sessionInput = useSessionInput(
  {
    ...{ sessionId: props.sessionId, terminal, keys, attachState, shown: () => shown.value, current },
    ...{ fullscreen: () => props.fullscreen, hasKeys: () => hasKeys.value, covered: () => overlays.covered },
    alive: session.alive,
    intent: () => focus.intent(true, terminal.element),
    afterMove: () => void focus.afterMove()
  },
  { store, entryMenu: useEntryMenuStore(), api, bindKeys }
)
const { pasteNotice } = sessionInput
/** Dateien aufs Terminal ziehen; es fügt sie ein wie aus der Zwischenablage. */
const { dragOverTerminal, dragOver, dragLeave, drop } = useTerminalDrop(
  () => ({ fullscreen: props.fullscreen, attachState: attachState.value }),
  keys,
  sessionInput.paste
)
const resized = useSessionTerminalFit(fit, () => props.fullscreen, current, sizing)

onMounted(async () => {
  const element = await focus.open(openLive)
  if (!element || !current()) return
  sessionInput.bind(element)
  terminal.onResize(session.resized)
  links.register(terminal)
  void session.attach()
})

onUnmounted(() => {
  session.dispose()
  sessionInput.dispose()
  links.dispose()
})
</script>

<template>
  <Teleport :to="target" :disabled="!target">
    <div
      class="pane terminal-surface"
      :class="{ preview: !fullscreen, 'drop-ready': dragOverTerminal }"
      :inert="!fullscreen"
      @dragover="dragOver"
      @dragleave="dragLeave"
      @drop="drop"
    >
      <div ref="host" class="host terminal-host" :class="{ waiting: !shown }"></div>
      <TerminalPasteNotice v-if="pasteNotice" />
      <SessionReconnect
        v-if="fullscreen && store.builds.get(sessionId)?.restartBlocked"
        @retry="store.retryAttach(sessionId)"
      />
      <TerminalLostBanner
        v-else-if="(connectionLost || endedWith) && shown"
        :message="connectionLost ? m().environment.terminal.connectionLost : endedWith!"
        :fullscreen="fullscreen"
        @reconnect="store.retryAttach(sessionId)"
      />
    </div>
  </Teleport>
  <TerminalLinkLayer :tip="linkTip" :question="linkQuestion" @answer="answerLink" />
</template>

<style scoped>
/* Lage, Abstand und Vorschau in der Kachel: `.terminal-surface` in styles/components.css. */

/* Bis das Bild steht, unsichtbar in voller Größe. Dann rund 120 ms Überblenden. */
.host {
  transition: opacity 120ms ease-out;
}

.host.waiting {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .host {
    transition: none;
  }

  /* Die Bildlaufleiste von xterm.js blendet sonst weiter ein und aus (gesehen in der E2E unter macOS in CI). */
  .host :deep(.xterm .xterm-scrollable-element > .scrollbar) {
    transition: none;
  }
}
</style>
