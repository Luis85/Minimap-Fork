<script setup lang="ts">
/** Entwurf: der Systemkontext mit dem System in der Mitte, als eigenständiges SVG und in der echten `C4Diagram`. */
import { computed, ref } from 'vue'
import { useClickdummy } from '@clickdummy/kit'
import C4Diagram from '@src/renderer/src/components/interactions/C4Diagram.vue'
import C4Legend from '@src/renderer/src/components/interactions/C4Legend.vue'
import { useMessages } from '@src/renderer/src/composables/use-i18n'
import { readC4Model } from '@src/shared/interactions/c4/read'
import { resolveC4View } from '@src/shared/interactions/c4/resolve'
import { c4Svg } from '@src/shared/interactions/export/architecture'
import { exportWordsOf } from '@src/shared/interactions/export/html'
import { layoutContext } from './kontext-layout'
import { contextSvg } from './kontext-svg'
import { crossed, few, load, longNames, minimap } from './modelle'

const dummy = useClickdummy()
const messages = useMessages()
const words = computed(() => messages.value.interactions.architecture)
const selected = ref<string>()

const source = dummy.load
  ? load
  : dummy.isOn('lange-namen')
    ? longNames
    : dummy.isOn('ein-nachbar')
      ? few
      : dummy.isOn('untereinander')
        ? crossed
        : minimap
const read = readC4Model(source)
if ('reason' in read) throw new Error(`${read.rule} ${read.path}`)
const { model } = read
const shown = resolveC4View(model, 'kontext')!
const layout = layoutContext(shown)!

const svg = computed(() =>
  dummy.state.value === 'bisher'
    ? c4Svg(model, shown, exportWordsOf(messages.value.interactionExport, messages.value.interactions).architecture)
    : contextSvg(
        model.title,
        model.revision,
        shown,
        layout,
        words.value,
        dummy.state.value === 'bild-dunkel' ? 'dunkel' : 'hell'
      )
)
const picture = computed(() => `data:image/svg+xml,${encodeURIComponent(svg.value)}`)
</script>

<template>
  <main class="page">
    <template v-if="dummy.state.value === 'app'">
      <C4Diagram
        :model="model"
        :shown="shown"
        :layout="layout"
        :zoom="1"
        :selected-id="selected"
        @select="selected = $event"
      />
      <C4Legend :shown="shown" />
    </template>
    <img v-else class="picture" :src="picture" :alt="words.diagramOf(model.title)" />
  </main>
</template>

<style scoped>
.page {
  display: grid;
  gap: 12px;
  align-content: start;
  height: 100vh;
  padding: 16px;
  overflow: auto;
}
.picture {
  max-width: 100%;
  height: auto;
}
</style>
