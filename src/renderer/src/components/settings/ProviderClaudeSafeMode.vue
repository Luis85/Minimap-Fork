<script setup lang="ts">
/**
 * Zeile „Claude Code im abgesicherten Modus starten“ in Anbieter › Vorgaben (agenten-zugriff/11, Entscheidung vom
 * 2026-12-21): setzt `--safe-mode` sofort, für alle Ordner, ohne den Entwurf des Abschnitts. Die Folge steht als ein
 * Satz darunter, weil sie nicht offensichtlich ist: Mit `--safe-mode` bekommen die Turns keinen MCP-Server.
 * Seit cli-aufrufe/08 steht der Wert als Eintrag `safe-mode` von Chat, Prüfung, Proben und Kontingent in
 * `cli-calls.json` (`CLAUDE_SAFE_MODE_PATHS`, Q29); ein Schalter für alle vier, aus setzt alle auf die Vorgabe zurück.
 * Die Zeile folgt `cliCalls.changed`.
 */
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { CLAUDE_SAFE_MODE_PATHS } from '../../../../shared/cli-calls/safe-mode'
import { api } from '../../app/api'
import { useMessages } from '../../composables/use-i18n'
import { useCliCallsStore } from '../../stores/cli-calls'
import SettingsRow from './SettingsRow.vue'

const t = useMessages()
const calls = useCliCallsStore()
const p = computed(() => t.value.providerSettings)
const on = ref(false)

async function load(): Promise<void> {
  const read = await Promise.resolve()
    .then(() => api.cliCalls.preview({ path: 'claude.chat' }))
    .catch(() => undefined)
  if (read && !('reason' in read)) on.value = read.overrides.entries?.['safe-mode'] === 'present'
}

async function toggle(checked: boolean): Promise<void> {
  on.value = checked
  for (const path of CLAUDE_SAFE_MODE_PATHS)
    await (checked
      ? calls.setEntry(path, 'safe-mode', 'present')
      : calls.reset({ scope: 'entry', path, entry: 'safe-mode' }))
  await load()
}

let unfollow: (() => void) | undefined
onMounted(() => {
  unfollow = api.cliCalls.onChanged(() => void load())
  void load()
})
onUnmounted(() => unfollow?.())
</script>

<template>
  <SettingsRow :label="p.claudeSafeMode" :note="p.claudeSafeModeNote" setting="claude-safe-mode" scope="all">
    <input
      type="checkbox"
      name="claude-safe-mode"
      :checked="on"
      @change="toggle(($event.target as HTMLInputElement).checked)"
    />
  </SettingsRow>
</template>
