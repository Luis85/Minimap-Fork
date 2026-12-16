<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef } from 'vue'
import type { TerminalId } from '../../../../shared/brands'
import type { StartScreen } from '../../../../shared/terminal'
import { terminalNotice } from '../../../../shared/terminal-notice'
import { api } from '../../app/api'
import { m } from '../../composables/use-i18n'
import { useXterm } from '../../composables/use-xterm'
import { useOutputAcks } from '../../composables/use-output-acks'
import { useTerminalIntent } from '../../composables/use-terminal-intent'
import { followTerminal } from '../../terminal/terminal-follow'
import { useOverlaysStore } from '../../stores/overlays'

/**
 * Das Terminal, in dem `claude --bg` beim Start einer neuen Session nach einer
 * Bestätigung fragt. Es zeigt nur diesen einen Aufruf. Verschwindet es, bricht
 * der Start ab: Claude Code hört dann ohne Session auf.
 */
const props = defineProps<{ requestId: number }>()
const emit = defineEmits<{ ready: [screen: StartScreen] }>()
/** Die Verbindung dieses Terminals; der Kern nennt dazu mit `terminal.opened` die Kennung (terminal/77). */
const connection = crypto.randomUUID()
let terminalId: TerminalId | undefined

const host = useTemplateRef('host')
const { terminal, open, fit } = useXterm(host)
const cleanups: (() => void)[] = []
const overlays = useOverlaysStore()
const focusIntent = useTerminalIntent([() => props.requestId, () => overlays.top?.id])
/** Was xterm gezeichnet hat, bestätigt es dem Hauptprozess (Flusskontrolle, terminal/78). */
const received = useOutputAcks(() => terminalId, connection)

onMounted(async () => {
  const stillWanted = focusIntent(true)
  if (!(await open()) || !host.value) return
  fit()
  cleanups.push(
    followTerminal(api.terminal, connection, {
      opened: (opened) => void (terminalId = opened.terminalId),
      data: ({ data }) => terminal.write(data, received(data.length)),
      // Ging es nicht wie gewohnt zu Ende, steht der Grund im Terminal, in der Sprache der App.
      exit: ({ exit }) => {
        const notice = terminalNotice(exit, m().failures.terminal)
        if (notice) terminal.write(notice)
      }
    })
  )
  const input = terminal.onData((data) => {
    if (terminalId) api.terminal.write({ terminalId, connection, data })
  })
  const resize = terminal.onResize((size) => {
    if (terminalId) api.terminal.resize({ terminalId, connection, size })
  })
  cleanups.push(
    () => input.dispose(),
    () => resize.dispose()
  )
  if (stillWanted() && !overlays.covered) terminal.focus()
  emit('ready', { size: { cols: terminal.cols, rows: terminal.rows }, connection })
})

onUnmounted(() => {
  for (const cleanup of cleanups) cleanup()
  api.newSession.closeTerminal({ requestId: props.requestId })
})
</script>

<template>
  <!-- Liegt im Rahmen des Session-Terminals (EnvironmentView.vue), mit dem
       Innenabstand von TerminalPane.vue. Das Fit-Addon misst die volle Höhe von `.host`. -->
  <div class="start-terminal">
    <div ref="host" class="host" />
  </div>
</template>

<style scoped>
.start-terminal {
  position: absolute;
  inset: 0;
  z-index: 1;
  background: var(--base);
  overflow: hidden;
}

.host {
  position: absolute;
  inset: 12px;
  overflow: hidden;
}
</style>
