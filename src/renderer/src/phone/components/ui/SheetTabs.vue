<script setup lang="ts" generic="Name extends string">
/** Die Reiter eines Blatts (remote-control/261); der Inhalt steht darunter. */
import { onTabKeys } from '../../../util/tab-keys'

defineProps<{
  tabs: readonly Name[]
  words: Record<Name, string>
  /** Wovon sie Abschnitte sind. */
  label: string
  /** Die Kennung des Inhalts darunter. */
  panel: string
}>()
const tab = defineModel<Name>({ required: true })
</script>

<template>
  <div
    class="flex rounded-xl bg-elevated p-1"
    role="tablist"
    :aria-label="label"
    @keydown="onTabKeys($event, tabs, tab, (name) => (tab = name))"
  >
    <button
      v-for="name in tabs"
      :key="name"
      type="button"
      role="tab"
      :data-tab="name"
      class="min-h-11 flex-1 cursor-pointer rounded-lg border-0 bg-transparent px-1 text-[15px] text-muted aria-selected:bg-accented aria-selected:font-semibold aria-selected:text-highlighted"
      :aria-controls="tab === name ? panel : undefined"
      :aria-selected="tab === name"
      :tabindex="tab === name ? 0 : -1"
      @click="tab = name"
    >
      {{ words[name] }}
    </button>
  </div>
</template>
