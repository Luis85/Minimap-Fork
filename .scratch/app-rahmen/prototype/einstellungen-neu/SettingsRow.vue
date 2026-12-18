<script setup lang="ts">
/**
 * Eine Zeile der Seite Einstellungen (app-rahmen/83, Entscheidungen 2 und 3): Beschriftung links, Bedienelement rechts,
 * eine Linie zur nächsten Zeile, wie die Zeilen der Inbox-Einstellungen. `folder` setzt das Wort „Dieser Ordner“ unter
 * die Beschriftung. Mit einem Bedienelement ist die Zeile ein `label`; mit mehreren (`group`) eine Gruppe mit Namen.
 * Schmal stapelt eine Container Query alle Zeilen gleich.
 */
import { computed, useId } from 'vue'
import { words } from './texte'

const props = defineProps<{ label: string; setting: string; folder?: boolean; group?: boolean }>()
const id = useId()
const scope = computed(() => (props.folder ? words().folderScope : ''))
</script>

<template>
  <div v-if="group" class="settings-row" role="group" :aria-labelledby="id" :data-setting="setting">
    <span class="settings-row-label"
      ><span :id="id">{{ label }}</span
      ><small v-if="scope" class="settings-row-scope">{{ scope }}</small></span
    >
    <span class="settings-row-control"><slot /></span>
  </div>
  <label v-else class="settings-row" :data-setting="setting">
    <span class="settings-row-label"
      ><span>{{ label }}</span
      ><small v-if="scope" class="settings-row-scope">{{ scope }}</small></span
    >
    <span class="settings-row-control"><slot /></span>
  </label>
</template>
